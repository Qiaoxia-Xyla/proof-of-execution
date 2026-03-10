class ProofOfExecutionApp {
    constructor() {
        this.currentUser = null;
        this.commitments = [];
        this.users = [];
        this.loadData();
        this.init();
    }
    init() {
        this.setupEventListeners();
        this.updateUI();
    }
    loadData() {
        const savedCommitments = localStorage.getItem('poe_commitments');
        const savedUsers = localStorage.getItem('poe_users');
        const savedUser = localStorage.getItem('poe_currentUser');
        if (savedCommitments) this.commitments = JSON.parse(savedCommitments);
        if (savedUsers) this.users = JSON.parse(savedUsers);
        if (savedUser) this.currentUser = JSON.parse(savedUser);
    }
    saveData() {
        localStorage.setItem('poe_commitments', JSON.stringify(this.commitments));
        localStorage.setItem('poe_users', JSON.stringify(this.users));
        if (this.currentUser) localStorage.setItem('poe_currentUser', JSON.stringify(this.currentUser));
    }
    setupEventListeners() {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.dataset.page;
                this.goToPage(page);
            });
        });
        document.getElementById('connectWalletBtn').addEventListener('click', () => this.connectWallet());
        document.getElementById('commitmentForm').addEventListener('submit', (e) => this.handleCommitmentSubmit(e));
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.renderHistoryTable();
            });
        });
        document.getElementById('searchCommitments').addEventListener('input', () => this.renderHistoryTable());
        document.querySelectorAll('.toggle input').forEach(input => {
            input.addEventListener('change', () => this.saveSettings());
        });
    }
    goToPage(pageName) {
        document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
        document.getElementById(pageName + '-page').classList.add('active');
        document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
        document.querySelector('[data-page="' + pageName + '"]').classList.add('active');
        if (pageName === 'profile') this.renderProfile();
        if (pageName === 'leaderboard') this.renderLeaderboard();
        if (pageName === 'history') this.renderHistoryTable();
    }
    connectWallet() {
        if (this.currentUser) {
            alert('Wallet already connected');
            return;
        }
        const walletAddress = '0x' + Math.random().toString(16).substr(2, 40);
        let user = this.users.find(u => u.address === walletAddress);
        if (!user) {
            user = {
                address: walletAddress,
                executionScore: 0,
                completedCount: 0,
                totalStaked: 0,
                earnedRewards: 0,
                createdAt: new Date().toISOString()
            };
            this.users.push(user);
        }
        this.currentUser = user;
        this.saveData();
        this.updateUI();
        alert('Wallet connected: ' + walletAddress);
    }
    disconnectWallet() {
        if (confirm('Are you sure you want to disconnect?')) {
            this.currentUser = null;
            this.saveData();
            this.updateUI();
            this.goToPage('dashboard');
        }
    }
    handleCommitmentSubmit(e) {
        e.preventDefault();
        if (!this.currentUser) {
            alert('Please connect wallet first');
            return;
        }
        const title = document.getElementById('commitTitle').value;
        const description = document.getElementById('commitDescription').value;
        const stake = parseFloat(document.getElementById('commitStake').value);
        const deadline = document.getElementById('commitDeadline').value;
        if (!title || !stake || !deadline) {
            alert('Please fill in all required fields');
            return;
        }
        const deadlineDate = new Date(deadline);
        const now = new Date();
        if (deadlineDate <= now) {
            alert('Deadline must be in the future');
            return;
        }
        const commitment = {
            id: Date.now().toString(),
            userId: this.currentUser.address,
            title: title,
            description: description,
            stake: stake,
            deadline: deadlineDate.toISOString(),
            createdAt: now.toISOString(),
            status: 'in-progress',
            completedAt: null
        };
        this.commitments.push(commitment);
        this.currentUser.totalStaked += stake;
        this.saveData();
        this.updateUI();
        document.getElementById('commitmentForm').reset();
        alert('Commitment created!');
        this.goToPage('dashboard');
    }
    getRank(score) {
        if (score >= 300) return 'PLATINUM';
        if (score >= 150) return 'GOLD';
        if (score >= 50) return 'SILVER';
        if (score >= 0) return 'BRONZE';
        return 'NO RANK';
    }
    calculateStats() {
        if (!this.currentUser) {
            return {
                score: 0,
                rank: 'No Rank',
                completedCount: 0,
                totalCount: 0,
                totalStaked: 0,
                earnedRewards: 0,
                completionRate: 0
            };
        }
        const userCommitments = this.commitments.filter(c => c.userId === this.currentUser.address);
        const completed = userCommitments.filter(c => c.status === 'completed').length;
        const completionRate = userCommitments.length > 0 ? Math.round((completed / userCommitments.length) * 100) : 0;
        return {
            score: this.currentUser.executionScore,
            rank: this.getRank(this.currentUser.executionScore),
            completedCount: this.currentUser.completedCount,
            totalCount: userCommitments.length,
            totalStaked: this.currentUser.totalStaked.toFixed(2),
            earnedRewards: this.currentUser.earnedRewards.toFixed(2),
            completionRate: completionRate
        };
    }
    updateUI() {
        const stats = this.calculateStats();
        const btn = document.getElementById('connectWalletBtn');
        if (this.currentUser) {
            btn.textContent = '💳 ' + this.currentUser.address.substring(0, 8) + '...' + this.currentUser.address.substring(-4);
            btn.style.opacity = '0.7';
            btn.disabled = true;
        } else {
            btn.textContent = '💳 CONNECT WALLET';
            btn.style.opacity = '1';
            btn.disabled = false;
        }
        document.getElementById('dashboardScore').textContent = stats.score;
        document.getElementById('dashboardRank').textContent = stats.rank;
        document.getElementById('dashboardCompleted').textContent = stats.completedCount;
        document.getElementById('dashboardTotal').textContent = stats.totalCount;
        document.getElementById('dashboardStaked').textContent = stats.totalStaked;
        document.getElementById('dashboardRewards').textContent = stats.earnedRewards;
        document.getElementById('profileScoreLarge').textContent = stats.score;
        document.getElementById('profileAddressShort').textContent = this.currentUser ? this.currentUser.address.substring(0, 8) + '...' + this.currentUser.address.substring(-4) : 'Not Connected';
        document.getElementById('profileBadgeLarge').textContent = stats.rank;
        document.getElementById('profileCompletionRate').textContent = stats.completionRate + '%';
        document.getElementById('profileTrustScore').textContent = stats.completionRate >= 80 ? 'Highly Trusted' : stats.completionRate >= 50 ? 'Trusted' : 'Building Trust';
        this.renderRecentCommitments();
    }
    renderRecentCommitments() {
        const container = document.getElementById('recentCommitments');
        if (!this.currentUser) {
            container.innerHTML = '<div class="empty-state">Connect wallet to see commitments</div>';
            return;
        }
        const userCommitments = this.commitments.filter(c => c.userId === this.currentUser.address).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4);
        if (userCommitments.length === 0) {
            container.innerHTML = '<div class="empty-state">No commitments yet</div>';
            return;
        }
        container.innerHTML = userCommitments.map(c => '<div class="recent-item" onclick="app.handleCommitmentAction(\'' + c.id + '\')"><div class="recent-item-info"><div class="recent-item-title">' + c.title + '</div><div class="recent-item-meta">' + c.stake + ' AVAX · Due ' + new Date(c.deadline).toLocaleDateString() + '</div></div><div class="recent-item-status status-' + c.status + '">' + c.status.replace('-', ' ').toUpperCase() + '</div></div>').join('');
    }
    handleCommitmentAction(commitmentId) {
        const commitment = this.commitments.find(c => c.id === commitmentId);
        if (!commitment) return;
        if (commitment.status === 'in-progress') {
            if (confirm('Mark "' + commitment.title + '" as completed?')) {
                const now = new Date();
                const deadline = new Date(commitment.deadline);
                if (now <= deadline) {
                    commitment.status = 'completed';
                    commitment.completedAt = now.toISOString();
                    const reward = commitment.stake * 1.1;
                    this.currentUser.earnedRewards += reward;
                    this.currentUser.executionScore += 10;
                    this.currentUser.completedCount += 1;
                    alert('Completed! You earned ' + reward.toFixed(2) + ' AVAX and +10 points!');
                } else {
                    commitment.status = 'failed';
                    this.currentUser.executionScore -= 5;
                    alert('Deadline passed. -5 points.');
                }
                this.saveData();
                this.updateUI();
            }
        }
    }
    renderHistoryTable() {
        const tbody = document.getElementById('historyTableBody');
        const filterBtn = document.querySelector('.filter-btn.active');
        const filter = filterBtn ? filterBtn.dataset.filter : 'all';
        const search = document.getElementById('searchCommitments').value.toLowerCase();
        if (!this.currentUser) {
            tbody.innerHTML = '<tr><td colspan="5" class="empty-state">Connect wallet to see history</td></tr>';
            return;
        }
        let commitments = this.commitments.filter(c => c.userId === this.currentUser.address);
        if (filter !== 'all') {
            commitments = commitments.filter(c => c.status === filter);
        }
        if (search) {
            commitments = commitments.filter(c => c.title.toLowerCase().includes(search));
        }
        if (commitments.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No commitments found</td></tr>';
            return;
        }
        tbody.innerHTML = commitments.map(c => '<tr onclick="app.handleCommitmentAction(\'' + c.id + '\')"><td>' + c.title + '</td><td><span class="recent-item-status status-' + c.status + '">' + c.status.replace('-', ' ').toUpperCase() + '</span></td><td>' + c.stake + ' AVAX</td><td>' + new Date(c.deadline).toLocaleDateString() + '</td><td>' + (c.completedAt ? new Date(c.completedAt).toLocaleDateString() : '—') + '</td></tr>').join('');
    }
    renderProfile() {
        if (!this.currentUser) {
            this.goToPage('dashboard');
            return;
        }
        const stats = this.calculateStats();
        document.getElementById('profileBannerColor').style.background = 'linear-gradient(135deg, var(--primary-color) 0%, #ff6b73 100%)';
        document.getElementById('profileScoreLargeMain').textContent = stats.score;
        document.getElementById('profileAddressMain').textContent = this.currentUser.address.substring(0, 8) + '...' + this.currentUser.address.substring(-4);
        document.getElementById('profileBadgeMain').textContent = stats.rank;
        document.getElementById('profileTotalCommitments').textContent = stats.totalCount;
        document.getElementById('profileCompletionRateMain').textContent = stats.completionRate + '%';
        document.getElementById('profileTotalStakedMain').textContent = stats.totalStaked + ' AVAX';
        document.getElementById('profileRewardsEarnedMain').textContent = stats.earnedRewards + ' AVAX';
        const userCommitments = this.commitments.filter(c => c.userId === this.currentUser.address).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
        const activityContainer = document.getElementById('recentActivity');
        if (userCommitments.length === 0) {
            activityContainer.innerHTML = '<div class="empty-state">No activity yet</div>';
        } else {
            activityContainer.innerHTML = userCommitments.map(c => {
                const statusColor = c.status === 'completed' ? '#2ecc71' : c.status === 'failed' ? '#e74c3c' : '#3498db';
                return '<div class="activity-item"><div class="activity-dot" style="background-color: ' + statusColor + '"></div><div><div class="activity-text">' + c.title + '</div><div class="activity-time">' + c.stake + ' AVAX · ' + new Date(c.createdAt).toLocaleDateString() + '</div></div></div>';
            }).join('');
        }
    }
    renderLeaderboard() {
        const leaderboard = this.users.map(user => {
            const userCommitments = this.commitments.filter(c => c.userId === user.address);
            const completed = userCommitments.filter(c => c.status === 'completed').length;
            const completionRate = userCommitments.length > 0 ? Math.round((completed / userCommitments.length) * 100) : 0;
            return { address: user.address, executionScore: user.executionScore, completedCount: user.completedCount, totalStaked: user.totalStaked, earnedRewards: user.earnedRewards, completionRate: completionRate, rank: this.getRank(user.executionScore) };
        }).sort((a, b) => b.executionScore - a.executionScore);
        const top3 = [null, null, null];
        if (leaderboard[0]) top3[1] = leaderboard[0];
        if (leaderboard[1]) top3[0] = leaderboard[1];
        if (leaderboard[2]) top3[2] = leaderboard[2];
        ['2', '1', '3'].forEach((num, idx) => {
            const user = top3[idx];
            const elem = document.getElementById('topRank' + num);
            if (user) {
                elem.querySelector('.rank-address').textContent = user.address.substring(0, 8) + '...' + user.address.substring(-4);
                elem.querySelector('.rank-score').textContent = user.executionScore;
                elem.querySelector('.rank-badge').textContent = user.rank;
                elem.querySelector('.rank-completion').textContent = user.completionRate + '% completion';
            }
        });
        const tbody = document.getElementById('leaderboardTableBody');
        if (leaderboard.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No users yet</td></tr>';
            return;
        }
        tbody.innerHTML = leaderboard.map((user, idx) => '<tr><td>#' + (idx + 1) + '</td><td style="font-family: \'Courier New\', monospace; font-size: 12px;">' + user.address.substring(0, 8) + '...' + user.address.substring(-4) + '</td><td>' + user.executionScore + '</td><td><span class="recent-item-status" style="background-color: rgba(255, 71, 87, 0.1); color: var(--primary-color);">' + user.rank + '</span></td><td>' + user.completionRate + '%</td><td>' + user.totalStaked.toFixed(2) + ' AVAX</td></tr>').join('');
    }
    saveSettings() {
    }
}
const app = new ProofOfExecutionApp();
