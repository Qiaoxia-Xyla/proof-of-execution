// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract ProofOfExecution {
    
    // ============ Structures ============
    
    struct Commitment {
        uint256 id;
        address user;
        string title;
        string description;
        uint256 stakeAmount;
        uint256 deadline;
        uint256 createdAt;
        uint256 completedAt;
        Status status;
    }
    
    struct UserProfile {
        address userAddress;
        uint256 executionScore;
        uint256 completedCount;
        uint256 totalStaked;
        uint256 earnedRewards;
        uint256 joinedAt;
    }
    
    enum Status { PENDING, COMPLETED, FAILED, CANCELLED }
    
    // ============ State Variables ============
    
    mapping(address => UserProfile) public users;
    mapping(uint256 => Commitment) public commitments;
    mapping(address => uint256[]) public userCommitments;
    
    uint256 public commitmentCounter = 0;
    address[] public allUsers;
    
    // ============ Events ============
    
    event CommitmentCreated(
        uint256 indexed commitmentId,
        address indexed user,
        string title,
        uint256 stakeAmount,
        uint256 deadline
    );
    
    event CommitmentCompleted(
        uint256 indexed commitmentId,
        address indexed user,
        uint256 reward
    );
    
    event CommitmentFailed(
        uint256 indexed commitmentId,
        address indexed user
    );
    
    event UserJoined(address indexed user);
    
    event RewardClaimed(address indexed user, uint256 amount);
    
    // ============ Modifiers ============
    
    modifier onlyCommitmentOwner(uint256 _commitmentId) {
        require(commitments[_commitmentId].user == msg.sender, "Not commitment owner");
        _;
    }
    
    modifier commitmentExists(uint256 _commitmentId) {
        require(commitmentCounter > _commitmentId, "Commitment does not exist");
        _;
    }
    
    // ============ Main Functions ============
    
    // User joins the platform
    function joinPlatform() external {
        require(users[msg.sender].userAddress == address(0), "Already registered");
        
        users[msg.sender] = UserProfile({
            userAddress: msg.sender,
            executionScore: 0,
            completedCount: 0,
            totalStaked: 0,
            earnedRewards: 0,
            joinedAt: block.timestamp
        });
        
        allUsers.push(msg.sender);
        emit UserJoined(msg.sender);
    }
    
    // Create a new commitment
    function createCommitment(
        string memory _title,
        string memory _description,
        uint256 _deadline
    ) external payable {
        require(users[msg.sender].userAddress != address(0), "Must join first");
        require(msg.value > 0, "Stake must be greater than 0");
        require(_deadline > block.timestamp, "Deadline must be in future");
        require(_deadline >= block.timestamp + 1 days, "Deadline must be at least 24 hours away");
        
        uint256 commitmentId = commitmentCounter;
        
        commitments[commitmentId] = Commitment({
            id: commitmentId,
            user: msg.sender,
            title: _title,
            description: _description,
            stakeAmount: msg.value,
            deadline: _deadline,
            createdAt: block.timestamp,
            completedAt: 0,
            status: Status.PENDING
        });
        
        userCommitments[msg.sender].push(commitmentId);
        users[msg.sender].totalStaked += msg.value;
        
        commitmentCounter++;
        
        emit CommitmentCreated(
            commitmentId,
            msg.sender,
            _title,
            msg.value,
            _deadline
        );
    }
    
    // Mark commitment as completed
    function markComplete(uint256 _commitmentId) external onlyCommitmentOwner(_commitmentId) commitmentExists(_commitmentId) {
        Commitment storage commitment = commitments[_commitmentId];
        require(commitment.status == Status.PENDING, "Commitment is not pending");
        
        if (block.timestamp <= commitment.deadline) {
            // On time completion
            commitment.status = Status.COMPLETED;
            commitment.completedAt = block.timestamp;
            
            uint256 reward = (commitment.stakeAmount * 110) / 100; // 110% return
            
            users[msg.sender].executionScore += 10;
            users[msg.sender].completedCount += 1;
            users[msg.sender].earnedRewards += reward;
            
            // Transfer reward to user
            (bool success, ) = msg.sender.call{value: reward}("");
            require(success, "Transfer failed");
            
            emit CommitmentCompleted(_commitmentId, msg.sender, reward);
        } else {
            // Late completion
            commitment.status = Status.FAILED;
            commitment.completedAt = block.timestamp;
            
            users[msg.sender].executionScore -= 5;
            
            emit CommitmentFailed(_commitmentId, msg.sender);
        }
    }
    
    // Cancel commitment
    function cancelCommitment(uint256 _commitmentId) external onlyCommitmentOwner(_commitmentId) commitmentExists(_commitmentId) {
        Commitment storage commitment = commitments[_commitmentId];
        require(commitment.status == Status.PENDING, "Can only cancel pending commitments");
        
        commitment.status = Status.CANCELLED;
        
        uint256 refund = (commitment.stakeAmount * 50) / 100; // 50% refund
        
        users[msg.sender].executionScore -= 3;
        users[msg.sender].totalStaked -= commitment.stakeAmount;
        
        (bool success, ) = msg.sender.call{value: refund}("");
        require(success, "Refund failed");
    }
    
    // ============ View Functions ============
    
    function getUserProfile(address _user) external view returns (UserProfile memory) {
        return users[_user];
    }
    
    function getCommitment(uint256 _commitmentId) external view commitmentExists(_commitmentId) returns (Commitment memory) {
        return commitments[_commitmentId];
    }
    
    function getUserCommitments(address _user) external view returns (uint256[] memory) {
        return userCommitments[_user];
    }
    
    function getUserCommitmentCount(address _user) external view returns (uint256) {
        return userCommitments[_user].length;
    }
    
    function getExecutionRank(address _user) external view returns (string memory) {
        uint256 score = users[_user].executionScore;
        if (score >= 300) return "PLATINUM";
        if (score >= 150) return "GOLD";
        if (score >= 50) return "SILVER";
        return "BRONZE";
    }
    
    function getAllUsers() external view returns (address[] memory) {
        return allUsers;
    }
    
    function getUserCount() external view returns (uint256) {
        return allUsers.length;
    }
    
    function calculateCompletionRate(address _user) external view returns (uint256) {
        uint256[] memory userComms = userCommitments[_user];
        if (userComms.length == 0) return 0;
        
        uint256 completed = 0;
        for (uint256 i = 0; i < userComms.length; i++) {
            if (commitments[userComms[i]].status == Status.COMPLETED) {
                completed++;
            }
        }
        
        return (completed * 100) / userComms.length;
    }
    
    // ============ Fallback ============
    
    receive() external payable {}
}
