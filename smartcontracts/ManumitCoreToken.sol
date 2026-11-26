
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.37;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract ManumitCoreToken is ERC20, Ownable {
    using SafeERC20 for IERC20;

    // =============================================================
    // TOKEN INFORMATION
    // =============================================================

    string private constant TOKEN_NAME = "MANUMIT CORE";
    string private constant TOKEN_SYMBOL = "MMC";

    // =============================================================
    // TOKEN ALLOCATION
    // =============================================================

    uint256 public constant TOTAL_SUPPLY =
        6_000_000_000 * 10 ** 18;

    uint256 public constant FOUNDATION_ALLOCATION =
        4_000_000_000 * 10 ** 18;

    uint256 public constant PRESALE_ALLOCATION =
        2_000_000_000 * 10 ** 18;

    uint256 public constant ROUND1_ALLOCATION =
        500_000_000 * 10 ** 18;

    uint256 public constant ROUND2_ALLOCATION =
        1_500_000_000 * 10 ** 18;

    uint256 public constant PRESALE_UNLOCK_TIME =
        1849478401;

    // =============================================================
    // PRESALE CONTRACT
    // =============================================================

    address public presaleContract;

    uint256 public presaleAllocationTransferred;

    // =============================================================
    // PRESALE DISTRIBUTION TRACKING
    // =============================================================

    uint256 public round1Distributed;
    uint256 public round2Distributed;

    // =============================================================
    // LOCKED PRESALE BALANCES
    // =============================================================

    mapping(address => uint256)
        public lockedPresaleBalance;

    mapping(address => uint256)
        public round1PresaleBalance;

    // =============================================================
    // EVENTS
    // =============================================================

    event PresaleContractSet(
        address indexed presaleContract
    );

    event PresaleAllocationTransferred(
        address indexed presaleContract,
        uint256 amount
    );

    event PresaleTokensReleased(
        address indexed recipient,
        uint256 amount,
        uint256 round
    );

    event UnsoldPresaleTokensWithdrawn(
        address indexed recipient,
        uint256 amount
    );

    // =============================================================
    // CONSTRUCTOR
    // =============================================================

    constructor(address initialOwner)
        ERC20(TOKEN_NAME, TOKEN_SYMBOL)
        Ownable(initialOwner)
    {
        require(
            initialOwner != address(0),
            "Invalid owner"
        );

        require(
            FOUNDATION_ALLOCATION + PRESALE_ALLOCATION ==
                TOTAL_SUPPLY,
            "Invalid token allocation"
        );

        require(
            ROUND1_ALLOCATION + ROUND2_ALLOCATION ==
                PRESALE_ALLOCATION,
            "Invalid round allocation"
        );

        _mint(initialOwner, TOTAL_SUPPLY);
    }

    // =============================================================
    // SET PRESALE CONTRACT
    // =============================================================

    function setPresaleContract(
        address _presaleContract
    )
        external
        onlyOwner
    {
        require(
            _presaleContract != address(0),
            "Invalid presale"
        );

        require(
            presaleContract == address(0),
            "Presale already set"
        );

        presaleContract = _presaleContract;

        emit PresaleContractSet(_presaleContract);
    }

    // =============================================================
    // TRANSFER PRESALE ALLOCATION
    // =============================================================

    function transferPresaleAllocation()
        external
        onlyOwner
    {
        require(
            presaleContract != address(0),
            "Presale not set"
        );

        require(
            presaleAllocationTransferred == 0,
            "Presale allocation already transferred"
        );

        uint256 amount = PRESALE_ALLOCATION;

        super._update(
            owner(),
            presaleContract,
            amount
        );

        presaleAllocationTransferred = amount;

        emit PresaleAllocationTransferred(
            presaleContract,
            amount
        );
    }

    // =============================================================
    // RECOVER ACCIDENTALLY SENT ERC20 TOKENS
    // =============================================================

    function recoverERC20(
        address token,
        address recipient,
        uint256 amount
    )
        external
        onlyOwner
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
            token != address(this),
            "Cannot recover MMC"
        );

        require(
            amount > 0,
            "Invalid amount"
        );

        IERC20(token).safeTransfer(
            recipient,
            amount
        );
    }

    // =============================================================
    // RELEASE PRESALE TOKENS TO BUYERS
    // ONLY PRESALE CONTRACT CAN CALL
    // =============================================================

    function releasePresaleTokens(
        address to,
        uint256 amount,
        uint256 round
    )
        external
    {
        require(
            msg.sender == presaleContract,
            "MMC: caller is not presale"
        );

        require(
            presaleContract != address(0),
            "MMC: presale not configured"
        );

        require(
            block.timestamp < PRESALE_UNLOCK_TIME,
            "MMC: presale already unlocked"
        );

        require(
            to != address(0),
            "Invalid recipient"
        );

        require(
            amount > 0,
            "Invalid amount"
        );

        require(
            balanceOf(presaleContract) >= amount,
            "MMC: insufficient presale balance"
        );

        // -------------------------
        // ROUND 1
        // -------------------------

        if (round == 1) {
            require(
                round1Distributed + amount <=
                    ROUND1_ALLOCATION,
                "Round 1 allocation exceeded"
            );

            round1Distributed += amount;

            round1PresaleBalance[to] += amount;
        }

        // -------------------------
        // ROUND 2
        // -------------------------

        else if (round == 2) {
            require(
                round2Distributed + amount <=
                    ROUND2_ALLOCATION,
                "Round 2 allocation exceeded"
            );

            round2Distributed += amount;

            lockedPresaleBalance[to] += amount;
        }

        else {
            revert("Invalid round");
        }

        // Bypass ordinary transfer restrictions.
        super._update(
            presaleContract,
            to,
            amount
        );

        emit PresaleTokensReleased(
            to,
            amount,
            round
        );
    }

    // =============================================================
    // WITHDRAW UNSOLD PRESALE MMC
    // ONLY CONFIGURED PRESALE CONTRACT CAN CALL
    // ONLY AFTER UNLOCK TIME
    // =============================================================

    function withdrawUnsoldPresaleTokens(
        address to,
        uint256 amount
    )
        external
    {
        require(
            msg.sender == presaleContract,
            "MMC: caller is not presale"
        );

        require(
            presaleContract != address(0),
            "MMC: presale not configured"
        );

        require(
            block.timestamp >= PRESALE_UNLOCK_TIME,
            "MMC: presale not unlocked"
        );

        require(
            to != address(0),
            "MMC: invalid recipient"
        );

        require(
            amount > 0,
            "MMC: invalid amount"
        );

        require(
            balanceOf(presaleContract) >= amount,
            "MMC: insufficient presale balance"
        );

        // Do not classify unsold tokens as buyer allocations.
        super._update(
            presaleContract,
            to,
            amount
        );

        emit UnsoldPresaleTokensWithdrawn(
            to,
            amount
        );
    }

    // =============================================================
    // LOCKED BALANCE
    // =============================================================

    function lockedBalance(
        address account
    )
        public
        view
        returns (uint256)
    {
        if (
            block.timestamp >= PRESALE_UNLOCK_TIME
        ) {
            return 0;
        }

        return lockedPresaleBalance[account];
    }

    // =============================================================
    // TRANSFERABLE BALANCE
    // =============================================================

    function transferableBalance(
        address account
    )
        public
        view
        returns (uint256)
    {
        uint256 balance = balanceOf(account);

        if (
            block.timestamp >= PRESALE_UNLOCK_TIME
        ) {
            return balance;
        }

        uint256 locked = lockedPresaleBalance[account];

        if (locked >= balance) {
            return 0;
        }

        return balance - locked;
    }

    // =============================================================
    // INTERNAL TRANSFER LOGIC
    // =============================================================

    function _update(
        address from,
        address to,
        uint256 value
    )
        internal
        override
    {
        // Allow minting.
        if (from == address(0)) {
            super._update(from, to, value);
            return;
        }

        // Block ordinary transfers from the presale contract.
        // Dedicated presale functions use super._update().
        if (
            from == presaleContract &&
            to != address(0)
        ) {
            revert("MMC: use presale release");
        }

        // Owner transfers are unrestricted.
        if (from == owner()) {
            super._update(from, to, value);
            return;
        }

        // All normal transfers are unrestricted after unlock.
        if (
            block.timestamp >= PRESALE_UNLOCK_TIME
        ) {
            super._update(from, to, value);
            return;
        }

        // Before unlock, protect Round 2 locked tokens.
        uint256 balance = balanceOf(from);

        uint256 locked = lockedPresaleBalance[from];

        uint256 transferable;

        if (locked >= balance) {
            transferable = 0;
        } else {
            transferable = balance - locked;
        }

        require(
            value <= transferable,
            "MMC: presale tokens locked"
        );

        super._update(from, to, value);
    }
}
