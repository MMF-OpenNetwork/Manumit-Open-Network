
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/math/Math.sol";
import "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";

interface IManumitCoreTokenPresale {
    function presaleContract() external view returns (address);

    function PRESALE_UNLOCK_TIME() external view returns (uint256);

    function releasePresaleTokens(
        address to,
        uint256 amount,
        uint256 round
    ) external;

    function withdrawUnsoldPresaleTokens(
        address to,
        uint256 amount
    ) external;
}

contract ManumitCorePresale is Ownable, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    // =============================================================
    // TOKEN
    // =============================================================

    IERC20 public immutable mmc;

    address public treasury;

    // =============================================================
    // ALLOCATIONS
    // =============================================================

    uint256 public constant MAX_PRESALE =
        2_000_000_000 * 1e18;

    uint256 public constant ROUND1_ALLOCATION =
        500_000_000 * 1e18;

    uint256 public constant ROUND2_ALLOCATION =
        1_500_000_000 * 1e18;

    uint256 public round1Sold;
    uint256 public round2Sold;
    uint256 public totalSold;

    mapping(address => uint256) public purchased;

    // =============================================================
    // ROUND TIMINGS
    // =============================================================

    uint256 public constant ROUND1_START = 1796601600;
    uint256 public constant ROUND1_END = 1804291200;

    uint256 public constant ROUND2_START = 1804291201;
    uint256 public constant ROUND2_END = 1846713600;

    uint256 public constant ROUND1_SETTLEMENT_DEADLINE =
        1849478400;

    uint256 public constant ROUND2_SETTLEMENT_DEADLINE =
        1849478400;

    // Must match the MMC token contract.
    uint256 public constant PRESALE_UNLOCK_TIME =
        1849478401;

    // =============================================================
    // ROUND PRICES
    // =============================================================

    uint256 public constant ROUND1_PRICE = 100_000;
    uint256 public constant ROUND2_PRICE = 120_000;

    // =============================================================
    // PAYMENT TOKENS AND ORACLES
    // =============================================================

    mapping(address => bool) public acceptedToken;

    mapping(address => AggregatorV3Interface)
        public paymentTokenFeed;

    uint256 public maxOracleAge = 3 hours;

    // =============================================================
    // OFFCHAIN SETTLEMENT
    // =============================================================

    mapping(address => bool) public offchainProcessor;

    mapping(bytes32 => bool)
        public processedOffchainPayment;

    // =============================================================
    // EVENTS
    // =============================================================

    event Purchased(
        address indexed buyer,
        address indexed paymentToken,
        uint256 paymentAmount,
        uint256 mmcAmount,
        uint256 price,
        uint256 round
    );

    event OffchainPurchased(
        address indexed buyer,
        address indexed processor,
        bytes32 indexed paymentId,
        uint256 paymentAmountUsd6,
        uint256 mmcAmount,
        uint256 price,
        uint256 round,
        uint256 paidAt
    );

    event OffchainProcessorUpdated(
        address indexed processor,
        bool authorized
    );

    event PaymentTokenConfigured(
        address indexed token,
        bool accepted,
        address indexed usdFeed
    );

    event OracleMaxAgeUpdated(uint256 maxAge);

    event TreasuryUpdated(
        address indexed oldTreasury,
        address indexed newTreasury
    );

    event TokenWithdrawn(
        address indexed token,
        address indexed recipient,
        uint256 amount
    );

    event UnsoldMMCWithdrawn(
        address indexed recipient,
        uint256 amount
    );

    // =============================================================
    // CONSTRUCTOR
    // =============================================================

    constructor(
        address owner_,
        address mmc_,
        address treasury_
    ) Ownable(owner_) {
        require(owner_ != address(0), "Invalid owner");
        require(mmc_ != address(0), "Invalid MMC");
        require(treasury_ != address(0), "Invalid treasury");

        mmc = IERC20(mmc_);
        treasury = treasury_;

        offchainProcessor[owner_] = true;

        emit OffchainProcessorUpdated(owner_, true);
    }

    // =============================================================
    // ROUND INFORMATION
    // =============================================================

    function currentRound()
        public
        view
        returns (uint256)
    {
        return roundAt(block.timestamp);
    }

    function roundAt(
        uint256 timestamp
    )
        public
        pure
        returns (uint256)
    {
        if (
            timestamp >= ROUND1_START &&
            timestamp <= ROUND1_END
        ) {
            return 1;
        }

        if (
            timestamp >= ROUND2_START &&
            timestamp <= ROUND2_END
        ) {
            return 2;
        }

        return 0;
    }

    function priceForRound(
        uint256 round
    )
        public
        pure
        returns (uint256)
    {
        if (round == 1) return ROUND1_PRICE;
        if (round == 2) return ROUND2_PRICE;

        revert("Invalid round");
    }

    function currentPrice()
        public
        view
        returns (uint256)
    {
        uint256 round = currentRound();

        require(round != 0, "Presale inactive");

        return priceForRound(round);
    }

    // =============================================================
    // MODIFIERS
    // =============================================================

    modifier onlyOffchainProcessor() {
        require(
            offchainProcessor[msg.sender],
            "Not authorized processor"
        );
        _;
    }

    modifier validMMCConfiguration() {
        IManumitCoreTokenPresale token =
            IManumitCoreTokenPresale(address(mmc));

        require(
            token.presaleContract() == address(this),
            "MMC: sale not registered"
        );

        require(
            token.PRESALE_UNLOCK_TIME() ==
                PRESALE_UNLOCK_TIME,
            "MMC: unlock mismatch"
        );

        _;
    }

    // =============================================================
    // CHAINLINK ORACLE
    // =============================================================

    function _readOracle18(
        AggregatorV3Interface feed
    )
        internal
        view
        returns (uint256)
    {
        require(
            address(feed) != address(0),
            "Oracle not configured"
        );

        (
            uint80 roundId,
            int256 answer,
            ,
            uint256 updatedAt,
            uint80 answeredInRound
        ) = feed.latestRoundData();

        require(answer > 0, "Invalid oracle price");

        require(
            updatedAt > 0 &&
            updatedAt <= block.timestamp,
            "Invalid oracle time"
        );

        require(
            block.timestamp - updatedAt <= maxOracleAge,
            "Stale oracle price"
        );

        require(
            answeredInRound >= roundId,
            "Incomplete oracle round"
        );

        uint8 feedDecimals = feed.decimals();

        require(
            feedDecimals <= 18,
            "Unsupported oracle decimals"
        );

        return
            uint256(answer) *
            (10 ** uint256(18 - feedDecimals));
    }

    function _tokenUsd6Value(
        address paymentToken,
        uint256 paymentAmount
    )
        internal
        view
        returns (uint256)
    {
        uint256 usdPrice18 = _readOracle18(
            paymentTokenFeed[paymentToken]
        );

        uint8 tokenDecimals =
            IERC20Metadata(paymentToken).decimals();

        require(
            tokenDecimals <= 36,
            "Unsupported token decimals"
        );

        uint256 tokenUnit =
            10 ** uint256(tokenDecimals);

        return Math.mulDiv(
            paymentAmount,
            usdPrice18,
            tokenUnit * 1e12
        );
    }

    function currentTokenPrice(
        address paymentToken
    )
        public
        view
        returns (uint256)
    {
        require(
            acceptedToken[paymentToken],
            "Token not accepted"
        );

        uint256 usdPrice18 = _readOracle18(
            paymentTokenFeed[paymentToken]
        );

        uint8 tokenDecimals =
            IERC20Metadata(paymentToken).decimals();

        require(
            tokenDecimals <= 36,
            "Unsupported token decimals"
        );

        uint256 tokenUnit =
            10 ** uint256(tokenDecimals);

        return Math.mulDiv(
            currentPrice(),
            tokenUnit * 1e12,
            usdPrice18
        );
    }

    // =============================================================
    // ONCHAIN PURCHASE
    // =============================================================

    function buy(
        address paymentToken,
        uint256 paymentAmount
    )
        external
        nonReentrant
        whenNotPaused
        validMMCConfiguration
    {
        _buyToken(paymentToken, paymentAmount, 0);
    }

    function buy(
        address paymentToken,
        uint256 paymentAmount,
        uint256 minMmcOut
    )
        external
        nonReentrant
        whenNotPaused
        validMMCConfiguration
    {
        _buyToken(
            paymentToken,
            paymentAmount,
            minMmcOut
        );
    }

    function _buyToken(
        address paymentToken,
        uint256 paymentAmount,
        uint256 minMmcOut
    )
        internal
    {
        uint256 round = currentRound();

        require(round != 0, "Presale inactive");

        require(
            acceptedToken[paymentToken],
            "Token not accepted"
        );

        require(
            paymentAmount > 0,
            "Invalid amount"
        );

        uint256 usdValue = _tokenUsd6Value(
            paymentToken,
            paymentAmount
        );

        require(usdValue > 0, "Amount too small");

        uint256 price = priceForRound(round);

        uint256 mmcAmount = Math.mulDiv(
            usdValue,
            1e18,
            price
        );

        require(mmcAmount > 0, "Amount too small");

        require(
            mmcAmount >= minMmcOut,
            "Slippage exceeded"
        );

        _checkPurchase(mmcAmount, round);

        IERC20 token = IERC20(paymentToken);

        uint256 balanceBefore = token.balanceOf(treasury);

        token.safeTransferFrom(
            msg.sender,
            treasury,
            paymentAmount
        );

        uint256 balanceAfter = token.balanceOf(treasury);

        require(
            balanceAfter >= balanceBefore,
            "Invalid treasury balance"
        );

        require(
            balanceAfter - balanceBefore == paymentAmount,
            "Fee-on-transfer unsupported"
        );

        _completePurchase(
            msg.sender,
            mmcAmount,
            round
        );

        emit Purchased(
            msg.sender,
            paymentToken,
            paymentAmount,
            mmcAmount,
            price,
            round
        );
    }

    // =============================================================
    // OFFCHAIN ROUND 1 AND ROUND 2 SETTLEMENT
    // =============================================================

    // Convenience version: payment is treated as paid now.
    // No active modifier, so the shared internal validation
    // controls the permitted payment and settlement dates.

    function recordOffchainPurchase(
        address buyer,
        uint256 paymentAmountUsd6,
        bytes32 paymentId
    )
        external
        nonReentrant
        whenNotPaused
        validMMCConfiguration
        onlyOffchainProcessor
    {
        _recordOffchainPurchase(
            buyer,
            paymentAmountUsd6,
            paymentId,
            block.timestamp,
            0
        );
    }

    // Explicit paidAt version: supports delayed settlement
    // for payments made during either presale round.

    function recordOffchainPurchase(
        address buyer,
        uint256 paymentAmountUsd6,
        bytes32 paymentId,
        uint256 paidAt,
        uint256 minMmcOut
    )
        external
        nonReentrant
        whenNotPaused
        validMMCConfiguration
        onlyOffchainProcessor
    {
        _recordOffchainPurchase(
            buyer,
            paymentAmountUsd6,
            paymentId,
            paidAt,
            minMmcOut
        );
    }

    function _recordOffchainPurchase(
        address buyer,
        uint256 paymentAmountUsd6,
        bytes32 paymentId,
        uint256 paidAt,
        uint256 minMmcOut
    )
        internal
    {
        require(
            buyer != address(0),
            "Invalid buyer"
        );

        require(
            paymentAmountUsd6 > 0,
            "Invalid payment amount"
        );

        require(
            paymentId != bytes32(0),
            "Invalid payment ID"
        );

        require(
            paidAt <= block.timestamp,
            "Invalid payment time"
        );

        require(
            !processedOffchainPayment[paymentId],
            "Payment already processed"
        );

        uint256 paymentRound = roundAt(paidAt);

        require(
            paymentRound != 0,
            "Payment outside round"
        );

        // Round-specific settlement deadline.
        if (paymentRound == 1) {
            require(
                block.timestamp <=
                    ROUND1_SETTLEMENT_DEADLINE,
                "Round1 settlement closed"
            );
        } else {
            require(
                block.timestamp <=
                    ROUND2_SETTLEMENT_DEADLINE,
                "Round2 settlement closed"
            );
        }

        require(
            block.timestamp < PRESALE_UNLOCK_TIME,
            "Presale already unlocked"
        );

        uint256 price = priceForRound(paymentRound);

        uint256 mmcAmount = Math.mulDiv(
            paymentAmountUsd6,
            1e18,
            price
        );

        require(mmcAmount > 0, "Amount too small");

        require(
            mmcAmount >= minMmcOut,
            "Slippage exceeded"
        );

        _checkPurchase(mmcAmount, paymentRound);

        // Mark payment before external token interaction.
        // Reverts automatically roll this change back.
        processedOffchainPayment[paymentId] = true;

        _completePurchase(
            buyer,
            mmcAmount,
            paymentRound
        );

        emit OffchainPurchased(
            buyer,
            msg.sender,
            paymentId,
            paymentAmountUsd6,
            mmcAmount,
            price,
            paymentRound,
            paidAt
        );
    }

    // =============================================================
    // PURCHASE VALIDATION
    // =============================================================

    function _checkPurchase(
        uint256 mmcAmount,
        uint256 round
    )
        internal
        view
    {
        require(
            round == 1 || round == 2,
            "Invalid round"
        );

        uint256 roundSold =
            round == 1 ? round1Sold : round2Sold;

        uint256 roundAllocation =
            round == 1
                ? ROUND1_ALLOCATION
                : ROUND2_ALLOCATION;

        require(
            roundSold + mmcAmount <= roundAllocation,
            "Round allocation exceeded"
        );

        require(
            totalSold + mmcAmount <= MAX_PRESALE,
            "Presale sold out"
        );

        require(
            mmc.balanceOf(address(this)) >= mmcAmount,
            "Insufficient MMC"
        );
    }

    // =============================================================
    // COMPLETE PURCHASE
    // =============================================================

    function _completePurchase(
        address buyer,
        uint256 mmcAmount,
        uint256 round
    )
        internal
    {
        if (round == 1) {
            round1Sold += mmcAmount;
        } else {
            round2Sold += mmcAmount;
        }

        totalSold += mmcAmount;

        purchased[buyer] += mmcAmount;

        IManumitCoreTokenPresale(address(mmc))
            .releasePresaleTokens(
                buyer,
                mmcAmount,
                round
            );
    }

    // =============================================================
    // QUOTES
    // =============================================================

    function quote(
        address paymentToken,
        uint256 paymentAmount
    )
        public
        view
        returns (uint256)
    {
        require(
            acceptedToken[paymentToken],
            "Token not accepted"
        );

        uint256 usdValue = _tokenUsd6Value(
            paymentToken,
            paymentAmount
        );

        return Math.mulDiv(
            usdValue,
            1e18,
            currentPrice()
        );
    }

    function quoteOffchain(
        uint256 paymentAmountUsd6
    )
        external
        view
        returns (uint256)
    {
        return Math.mulDiv(
            paymentAmountUsd6,
            1e18,
            currentPrice()
        );
    }

    function quoteOffchainForRound(
        uint256 paymentAmountUsd6,
        uint256 round
    )
        external
        pure
        returns (uint256)
    {
        return Math.mulDiv(
            paymentAmountUsd6,
            1e18,
            priceForRound(round)
        );
    }

    // =============================================================
    // PAYMENT TOKEN CONFIGURATION
    // =============================================================

    function setPaymentToken(
        address token,
        bool accepted,
        address usdFeed
    )
        external
        onlyOwner
    {
        require(
            token != address(0),
            "Invalid token"
        );

        require(
            token != address(mmc),
            "MMC cannot be payment token"
        );

        if (accepted) {
            require(
                usdFeed != address(0),
                "Invalid price feed"
            );

            require(
                IERC20Metadata(token).decimals() <= 36,
                "Unsupported token decimals"
            );

            AggregatorV3Interface feed =
                AggregatorV3Interface(usdFeed);

            require(
                feed.decimals() <= 18,
                "Unsupported feed decimals"
            );
        }

        acceptedToken[token] = accepted;

        paymentTokenFeed[token] =
            AggregatorV3Interface(usdFeed);

        emit PaymentTokenConfigured(
            token,
            accepted,
            usdFeed
        );
    }

    // =============================================================
    // ORACLE CONFIGURATION
    // =============================================================

    function setMaxOracleAge(
        uint256 newMaxAge
    )
        external
        onlyOwner
    {
        require(
            newMaxAge >= 5 minutes &&
            newMaxAge <= 1 days,
            "Invalid max age"
        );

        maxOracleAge = newMaxAge;

        emit OracleMaxAgeUpdated(newMaxAge);
    }

    // =============================================================
    // OFFCHAIN PROCESSOR CONFIGURATION
    // =============================================================

    function setOffchainProcessor(
        address processor,
        bool authorized
    )
        external
        onlyOwner
    {
        require(
            processor != address(0),
            "Invalid processor"
        );

        offchainProcessor[processor] = authorized;

        emit OffchainProcessorUpdated(
            processor,
            authorized
        );
    }

    // =============================================================
    // TREASURY CONFIGURATION
    // =============================================================

    function setTreasury(
        address newTreasury
    )
        external
        onlyOwner
    {
        require(
            newTreasury != address(0),
            "Invalid treasury"
        );

        address oldTreasury = treasury;

        treasury = newTreasury;

        emit TreasuryUpdated(
            oldTreasury,
            newTreasury
        );
    }

    // =============================================================
    // PAUSE
    // =============================================================

    function pause()
        external
        onlyOwner
    {
        _pause();
    }

    function unpause()
        external
        onlyOwner
    {
        _unpause();
    }

    // =============================================================
    // WITHDRAW OTHER ERC20 TOKENS
    // =============================================================

    function withdrawToken(
        address token,
        uint256 amount,
        address recipient
    )
        external
        onlyOwner
        nonReentrant
    {
        require(
            token != address(0),
            "Invalid token"
        );

        require(
            recipient != address(0),
            "Invalid recipient"
        );

        require(
            token != address(mmc),
            "Cannot withdraw MMC"
        );

        require(
            amount > 0,
            "Invalid amount"
        );

        IERC20(token).safeTransfer(
            recipient,
            amount
        );

        emit TokenWithdrawn(
            token,
            recipient,
            amount
        );
    }

    // =============================================================
    // WITHDRAW UNSOLD MMC
    // =============================================================

    function withdrawUnsoldMMC(
        address recipient
    )
        external
        onlyOwner
        nonReentrant
        validMMCConfiguration
    {
        require(
            block.timestamp >= PRESALE_UNLOCK_TIME,
            "Presale not unlocked"
        );

        require(
            recipient != address(0),
            "Invalid recipient"
        );

        uint256 unsold = mmc.balanceOf(address(this));

        require(
            unsold > 0,
            "No unsold MMC"
        );

        IManumitCoreTokenPresale(address(mmc))
            .withdrawUnsoldPresaleTokens(
                recipient,
                unsold
            );

        emit UnsoldMMCWithdrawn(
            recipient,
            unsold
        );
    }

    // =============================================================
    // PRESALE INFORMATION
    // =============================================================

    function remaining()
        external
        view
        returns (uint256)
    {
        return MAX_PRESALE - totalSold;
    }

    function soldOut()
        external
        view
        returns (bool)
    {
        return totalSold >= MAX_PRESALE;
    }

    function presaleInventory()
        external
        view
        returns (uint256)
    {
        return mmc.balanceOf(address(this));
    }

    function settlementStatus()
        external
        view
        returns (
            bool round1Open,
            bool round2Open,
            bool withdrawalsOpen
        )
    {
        round1Open =
            block.timestamp <= ROUND1_SETTLEMENT_DEADLINE &&
            block.timestamp < PRESALE_UNLOCK_TIME;

        round2Open =
            block.timestamp <= ROUND2_SETTLEMENT_DEADLINE &&
            block.timestamp < PRESALE_UNLOCK_TIME;

        withdrawalsOpen =
            block.timestamp >= PRESALE_UNLOCK_TIME;
    }
}
