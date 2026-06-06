// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

/// @title MarketVault
/// @notice Isolated lending vault for a single LatAm→China trade corridor.
///         Lenders deposit MockUSDC; the vault owner (backend) funds trade escrows.
///         Each vault is independent — a frozen vault does not affect others.
contract MarketVault {
    // -------------------------------------------------------------------------
    // State
    // -------------------------------------------------------------------------

    address public owner;
    address public immutable token; // MockUSDC (ERC-20, 6 decimals)
    string public corridorName;     // e.g. "COP/CNH"
    bool public frozen;

    mapping(address => uint256) public deposits; // lender balances
    uint256 public totalDeposited;
    uint256 public totalLocked; // funds committed to active escrows

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    event Deposited(address indexed lender, uint256 amount);
    event Withdrawn(address indexed lender, uint256 amount);
    event EscrowFunded(bytes32 indexed escrowId, uint256 amount);
    event Frozen(string reason);
    event Unfrozen();

    // -------------------------------------------------------------------------
    // Modifiers
    // -------------------------------------------------------------------------

    modifier onlyOwner() {
        require(msg.sender == owner, "MarketVault: not owner");
        _;
    }

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    constructor(address _token, string memory _corridorName) {
        require(_token != address(0), "MarketVault: zero token address");
        owner = msg.sender;
        token = _token;
        corridorName = _corridorName;
    }

    // -------------------------------------------------------------------------
    // Lender functions
    // -------------------------------------------------------------------------

    /// @notice Deposit USDC into the vault.
    /// @param amount Amount of MockUSDC to deposit (6 decimals).
    function deposit(uint256 amount) external {
        require(!frozen, "MarketVault: vault is frozen");
        require(amount > 0, "MarketVault: zero amount");

        bool ok = IERC20(token).transferFrom(msg.sender, address(this), amount);
        require(ok, "MarketVault: transferFrom failed");

        deposits[msg.sender] += amount;
        totalDeposited += amount;

        emit Deposited(msg.sender, amount);
    }

    /// @notice Withdraw previously deposited USDC.
    /// @param amount Amount of MockUSDC to withdraw.
    function withdraw(uint256 amount) external {
        require(amount > 0, "MarketVault: zero amount");
        require(deposits[msg.sender] >= amount, "MarketVault: insufficient balance");
        require(availableLiquidity() >= amount, "MarketVault: insufficient liquidity");

        deposits[msg.sender] -= amount;
        totalDeposited -= amount;

        bool ok = IERC20(token).transfer(msg.sender, amount);
        require(ok, "MarketVault: transfer failed");

        emit Withdrawn(msg.sender, amount);
    }

    // -------------------------------------------------------------------------
    // Owner (backend) functions
    // -------------------------------------------------------------------------

    /// @notice Transfer USDC to an escrow contract to fund a trade.
    /// @param escrowId  Off-chain trade identifier.
    /// @param escrowContract  Address of the TradeEscrow contract.
    /// @param amount    Amount to transfer (must be <= availableLiquidity).
    function fundEscrow(
        bytes32 escrowId,
        address escrowContract,
        uint256 amount
    ) external onlyOwner {
        require(!frozen, "MarketVault: vault is frozen");
        require(escrowContract != address(0), "MarketVault: zero escrow address");
        require(amount > 0, "MarketVault: zero amount");
        require(availableLiquidity() >= amount, "MarketVault: insufficient liquidity");

        totalLocked += amount;

        bool ok = IERC20(token).transfer(escrowContract, amount);
        require(ok, "MarketVault: transfer to escrow failed");

        emit EscrowFunded(escrowId, amount);
    }

    /// @notice Called by the backend after an escrow is released or refunded.
    ///         Decrements totalLocked so those funds are recognised as available again
    ///         (the USDC itself has already left the vault — this is purely accounting).
    /// @param amount Amount that was locked for the escrow.
    function onEscrowReleased(bytes32, uint256 amount) external onlyOwner {
        require(totalLocked >= amount, "MarketVault: underflow");
        totalLocked -= amount;
    }

    /// @notice Freeze the vault, blocking deposits and new escrow funding.
    function freeze(string calldata reason) external onlyOwner {
        frozen = true;
        emit Frozen(reason);
    }

    /// @notice Unfreeze the vault.
    function unfreeze() external onlyOwner {
        frozen = false;
        emit Unfrozen();
    }

    // -------------------------------------------------------------------------
    // View functions
    // -------------------------------------------------------------------------

    /// @notice Returns the USDC that is deposited but not yet locked in escrows.
    function availableLiquidity() public view returns (uint256) {
        return totalDeposited - totalLocked;
    }
}
