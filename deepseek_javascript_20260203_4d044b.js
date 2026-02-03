// Main Application Controller

class StockManager {
    constructor() {
        this.inventory = [];
        this.transactions = [];
        this.settings = {};
        this.categories = [];
        this.charts = {};
        this.currentUser = null;
        
        this.init();
    }

    // Initialize application
    async init() {
        try {
            // Load data from localStorage
            this.loadData();
            
            // Initialize UI
            this.initUI();
            
            // Set up event listeners
            this.setupEventListeners();
            
            // Update all displays
            this.updateAllDisplays();
            
            // Show welcome message
            StockUtils.showToast('Stock Management System loaded successfully!', 'success');
            
            console.log('Stock Manager initialized successfully');
        } catch (error) {
            StockUtils.handleError(error, 'Failed to initialize application');
            this.initializeSampleData();
        }
    }

    // Load data from localStorage
    loadData() {
        this.inventory = StockUtils.getFromStorage('inventory', []);
        this.transactions = StockUtils.getFromStorage('transactions', []);
        this.settings = StockUtils.getFromStorage('settings', this.getDefaultSettings());
        this.categories = StockUtils.getFromStorage('categories', []);
        this.currentUser = StockUtils.getFromStorage('currentUser', null);
    }

    // Save data to localStorage
    saveData() {
        StockUtils.saveToStorage('inventory', this.inventory);
        StockUtils.saveToStorage('transactions', this.transactions);
        StockUtils.saveToStorage('settings', this.settings);
        StockUtils.saveToStorage('categories', this.categories);
        if (this.currentUser) {
            StockUtils.saveToStorage('currentUser', this.currentUser);
        }
    }

    // Get default settings
    getDefaultSettings() {
        return {
            currency: '৳',
            decimalPlaces: 2,
            dateFormat: 'DD/MM/YYYY',
            autoSave: true,
            lowStockAlert: true,
            theme: 'light',
            language: 'en',
            notifications: true,
            backupInterval: 24, // hours
            defaultUnit: 'Pcs',
            defaultCategory: 'General'
        };
    }

    // Initialize UI components
    initUI() {
        this.updateDateTime();
        this.initNavigation();
        this.initDashboard();
        this.initInventoryTable();
        this.initTransactionForm();
        this.initReports();
        this.initSettings();
        
        // Start auto-save if enabled
        if (this.settings.autoSave) {
            this.startAutoSave();
        }
        
        // Start low stock check if enabled
        if (this.settings.lowStockAlert) {
            this.startLowStockCheck();
        }
    }

    // Update date and time display
    updateDateTime() {
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-BD', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        const timeStr = now.toLocaleTimeString('en-BD');
        
        const dateTimeElement = document.getElementById('currentDateTime');
        if (dateTimeElement) {
            dateTimeElement.textContent = `${dateStr} | ${timeStr}`;
        }
        
        // Update every minute
        setTimeout(() => this.updateDateTime(), 60000);
    }

    // Initialize navigation
    initNavigation() {
        // Set up tab switching
        const tabs = document.querySelectorAll('[data-tab]');
        tabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                const tabId = tab.getAttribute('data-tab');
                this.showSection(tabId);
                
                // Update active tab
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
            });
        });
        
        // Show dashboard by default
        this.showSection('dashboard');
    }

    // Show section by ID
    showSection(sectionId) {
        // Hide all sections
        const sections = document.querySelectorAll('.section-content');
        sections.forEach(section => {
            section.classList.add('d-none');
            section.classList.remove('fade-in');
        });
        
        // Show selected section
        const section = document.getElementById(sectionId);
        if (section) {
            section.classList.remove('d-none');
            setTimeout(() => {
                section.classList.add('fade-in');
            }, 10);
            
            // Load section-specific data
            this.loadSectionData(sectionId);
        }
    }

    // Load section-specific data
    loadSectionData(sectionId) {
        switch(sectionId) {
            case 'dashboard':
                this.updateDashboard();
                break;
            case 'inventory':
                this.updateInventoryTable();
                break;
            case 'transactions':
                this.updateTransactionForm();
                break;
            case 'reports':
                this.updateReports();
                break;
            case 'settings':
                this.updateSettingsForm();
                break;
        }
    }

    // Initialize dashboard
    initDashboard() {
        this.updateStatistics();
        this.initDashboardCharts();
        this.updateRecentTransactions();
        this.updateLowStockAlerts();
    }

    // Update dashboard statistics
    updateStatistics() {
        const totalItems = this.inventory.length;
        const sufficientStock = this.inventory.filter(item => item.quantity > item.minStock).length;
        const lowStock = this.inventory.filter(item => item.quantity <= item.minStock && item.quantity > 0).length;
        const outOfStock = this.inventory.filter(item => item.quantity <= 0).length;
        const totalValue = this.calculateTotalStockValue();
        
        // Update statistics cards
        this.updateElement('totalItems', totalItems);
        this.updateElement('sufficientStock', sufficientStock);
        this.updateElement('lowStockCount', lowStock);
        this.updateElement('outOfStockCount', outOfStock);
        this.updateElement('totalStockValue', StockUtils.formatCurrency(totalValue, this.settings.currency));
    }

    // Initialize dashboard charts
    initDashboardCharts() {
        // Stock distribution chart
        const stockCtx = document.getElementById('stockChart');
        if (stockCtx) {
            this.charts.stockChart = this.createStockChart(stockCtx);
        }
        
        // Transaction trend chart
        const trendCtx = document.getElementById('trendChart');
        if (trendCtx) {
            this.charts.trendChart = this.createTrendChart(trendCtx);
        }
    }

    // Create stock chart
    createStockChart(ctx) {
        const sufficient = this.inventory.filter(item => item.quantity > item.minStock).length;
        const low = this.inventory.filter(item => item.quantity <= item.minStock && item.quantity > 0).length;
        const out = this.inventory.filter(item => item.quantity <= 0).length;
        
        return StockUtils.createChart(ctx, 'doughnut', {
            labels: ['Sufficient Stock', 'Low Stock', 'Out of Stock'],
            datasets: [{
                data: [sufficient, low, out],
                backgroundColor: ['#27ae60', '#f39c12', '#e74c3c'],
                borderWidth: 1
            }]
        }, {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom'
                },
                title: {
                    display: true,
                    text: 'Stock Distribution'
                }
            }
        });
    }

    // Create trend chart
    createTrendChart(ctx) {
        const last7Days = this.getLast7DaysData();
        
        return StockUtils.createChart(ctx, 'line', {
            labels: last7Days.labels,
            datasets: [
                {
                    label: 'Stock In',
                    data: last7Days.inData,
                    borderColor: '#27ae60',
                    backgroundColor: 'rgba(39, 174, 96, 0.1)',
                    tension: 0.4
                },
                {
                    label: 'Stock Out',
                    data: last7Days.outData,
                    borderColor: '#e74c3c',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    tension: 0.4
                }
            ]
        }, {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: '7-Day Transaction Trend'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Quantity'
                    }
                }
            }
        });
    }

    // Get last 7 days data for chart
    getLast7DaysData() {
        const labels = [];
        const inData = [];
        const outData = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toLocaleDateString('en-BD', { day: 'numeric', month: 'short' });
            labels.push(dateStr);
            
            // Get transactions for this date
            const dateKey = date.toISOString().split('T')[0];
            const dayTransactions = this.transactions.filter(t => 
                t.date.startsWith(dateKey)
            );
            
            const dayIn = dayTransactions
                .filter(t => t.type === 'IN' || t.type === 'ADJUST_IN')
                .reduce((sum, t) => sum + t.quantity, 0);
            
            const dayOut = dayTransactions
                .filter(t => t.type === 'OUT' || t.type === 'ADJUST_OUT' || t.type === 'DAMAGE')
                .reduce((sum, t) => sum + t.quantity, 0);
            
            inData.push(dayIn);
            outData.push(dayOut);
        }
        
        return { labels, inData, outData };
    }

    // Update recent transactions
    updateRecentTransactions() {
        const container = document.getElementById('recentTransactions');
        if (!container) return;
        
        const recent = this.transactions.slice(0, 10);
        container.innerHTML = '';
        
        recent.forEach(transaction => {
            const item = document.createElement('div');
            item.className = 'list-group-item list-group-item-action';
            item.innerHTML = `
                <div class="d-flex w-100 justify-content-between">
                    <small class="text-muted">${transaction.date}</small>
                    <span class="badge ${transaction.type === 'IN' ? 'bg-success' : 'bg-danger'}">
                        ${transaction.type}
                    </span>
                </div>
                <p class="mb-1">${transaction.itemName}</p>
                <small class="text-muted">${transaction.quantity} ${transaction.unit} | ${transaction.remarks || ''}</small>
            `;
            container.appendChild(item);
        });
    }

    // Update low stock alerts
    updateLowStockAlerts() {
        const container = document.getElementById('lowStockAlerts');
        if (!container) return;
        
        const lowStockItems = this.inventory
            .filter(item => item.quantity <= item.minStock)
            .sort((a, b) => a.quantity - b.quantity)
            .slice(0, 10);
        
        container.innerHTML = '';
        
        lowStockItems.forEach(item => {
            const shortage = item.minStock - item.quantity;
            const alert = document.createElement('div');
            alert.className = 'alert alert-warning alert-dismissible fade show';
            alert.innerHTML = `
                <strong>${item.name} (${item.code})</strong>
                <br>
                Current: ${item.quantity} ${item.unit} | Minimum: ${item.minStock} ${item.unit}
                <br>
                <small>Shortage: ${shortage} ${item.unit}</small>
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            `;
            container.appendChild(alert);
        });
    }

    // Initialize inventory table
    initInventoryTable() {
        this.updateInventoryTable();
        this.initInventorySearch();
        this.initCategoryFilter();
    }

    // Update inventory table
    updateInventoryTable() {
        const tbody = document.getElementById('inventoryTableBody');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        this.inventory.forEach((item, index) => {
            const status = this.getStockStatus(item);
            const rowClass = status === 'low' ? 'low-stock-row' : status === 'out' ? 'out-of-stock' : '';
            const statusBadge = this.getStatusBadge(status);
            
            const row = document.createElement('tr');
            row.className = rowClass;
            row.innerHTML = `
                <td>${index + 1}</td>
                <td><strong>${item.code}</strong></td>
                <td>${item.name}</td>
                <td><span class="badge bg-secondary">${item.category}</span></td>
                <td><strong>${StockUtils.formatNumber(item.quantity)}</strong> ${item.unit}</td>
                <td>${StockUtils.formatNumber(item.minStock)} ${item.unit}</td>
                <td>${StockUtils.formatCurrency(item.lastPrice || 0, this.settings.currency)}</td>
                <td>${statusBadge}</td>
                <td class="no-print">
                    <button onclick="stockManager.viewItem('${item.code}')" class="btn btn-sm btn-info" title="View Details">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button onclick="stockManager.editItem('${item.code}')" class="btn btn-sm btn-warning" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="stockManager.adjustStock('${item.code}')" class="btn btn-sm btn-primary" title="Adjust Stock">
                        <i class="fas fa-sliders-h"></i>
                    </button>
                    <button onclick="stockManager.deleteItem('${item.code}')" class="btn btn-sm btn-danger" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
        
        this.updateElement('inventoryCount', this.inventory.length);
    }

    // Initialize inventory search
    initInventorySearch() {
        const searchInput = document.getElementById('inventorySearch');
        if (searchInput) {
            searchInput.addEventListener('keyup', StockUtils.debounce(() => {
                this.filterInventoryTable();
            }, 300));
        }
    }

    // Initialize category filter
    initCategoryFilter() {
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            // Extract unique categories
            const categories = [...new Set(this.inventory.map(item => item.category).filter(Boolean))];
            
            categoryFilter.innerHTML = '<option value="">All Categories</option>';
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category;
                option.textContent = category;
                categoryFilter.appendChild(option);
            });
            
            categoryFilter.addEventListener('change', () => {
                this.filterInventoryTable();
            });
        }
    }

    // Filter inventory table
    filterInventoryTable() {
        const searchInput = document.getElementById('inventorySearch');
        const categoryFilter = document.getElementById('categoryFilter');
        
        const searchTerm = (searchInput?.value || '').toLowerCase();
        const category = categoryFilter?.value || '';
        
        const filteredItems = this.inventory.filter(item => {
            const matchesSearch = item.code.toLowerCase().includes(searchTerm) || 
                                 item.name.toLowerCase().includes(searchTerm);
            const matchesCategory = !category || item.category === category;
            return matchesSearch && matchesCategory;
        });
        
        this.updateFilteredInventoryTable(filteredItems);
    }

    // Update filtered inventory table
    updateFilteredInventoryTable(filteredItems) {
        const tbody = document.getElementById('inventoryTableBody');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        filteredItems.forEach((item, index) => {
            const status = this.getStockStatus(item);
            const rowClass = status === 'low' ? 'low-stock-row' : status === 'out' ? 'out-of-stock' : '';
            const statusBadge = this.getStatusBadge(status);
            
            const row = document.createElement('tr');
            row.className = rowClass;
            row.innerHTML = `
                <td>${index + 1}</td>
                <td><strong>${item.code}</strong></td>
                <td>${item.name}</td>
                <td><span class="badge bg-secondary">${item.category}</span></td>
                <td><strong>${StockUtils.formatNumber(item.quantity)}</strong> ${item.unit}</td>
                <td>${StockUtils.formatNumber(item.minStock)} ${item.unit}</td>
                <td>${StockUtils.formatCurrency(item.lastPrice || 0, this.settings.currency)}</td>
                <td>${statusBadge}</td>
                <td class="no-print">
                    <button onclick="stockManager.viewItem('${item.code}')" class="btn btn-sm btn-info" title="View Details">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button onclick="stockManager.editItem('${item.code}')" class="btn btn-sm btn-warning" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="stockManager.adjustStock('${item.code}')" class="btn btn-sm btn-primary" title="Adjust Stock">
                        <i class="fas fa-sliders-h"></i>
                    </button>
                    <button onclick="stockManager.deleteItem('${item.code}')" class="btn btn-sm btn-danger" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
        
        this.updateElement('inventoryCount', filteredItems.length);
    }

    // Initialize transaction form
    initTransactionForm() {
        this.updateItemSelect();
        this.setupTransactionForm();
        this.initQuickActions();
    }

    // Update item select dropdown
    updateItemSelect() {
        const select = document.getElementById('itemSelect');
        if (!select) return;
        
        select.innerHTML = '<option value="">Select Item...</option>';
        this.inventory.forEach(item => {
            const option = document.createElement('option');
            option.value = item.code;
            option.textContent = `${item.name} (${item.code}) - Stock: ${StockUtils.formatNumber(item.quantity)} ${item.unit}`;
            select.appendChild(option);
        });
    }

    // Setup transaction form
    setupTransactionForm() {
        const form = document.getElementById('transactionForm');
        if (!form) return;
        
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleTransaction();
        });
        
        // Update item info when selected
        const itemSelect = document.getElementById('itemSelect');
        if (itemSelect) {
            itemSelect.addEventListener('change', () => {
                this.updateItemInfo();
            });
        }
        
        // Calculate total price
        const quantityInput = document.getElementById('quantity');
        const priceInput = document.getElementById('unitPrice');
        const totalPriceInput = document.getElementById('totalPrice');
        
        if (quantityInput && priceInput && totalPriceInput) {
            const calculateTotal = () => {
                const quantity = parseFloat(quantityInput.value) || 0;
                const price = parseFloat(priceInput.value) || 0;
                totalPriceInput.value = StockUtils.formatNumber(quantity * price);
            };
            
            quantityInput.addEventListener('input', calculateTotal);
            priceInput.addEventListener('input', calculateTotal);
        }
    }

    // Update item info
    updateItemInfo() {
        const itemSelect = document.getElementById('itemSelect');
        const infoDiv = document.getElementById('itemInfo');
        
        if (!itemSelect || !infoDiv) return;
        
        const itemCode = itemSelect.value;
        if (!itemCode) {
            infoDiv.innerHTML = '';
            return;
        }
        
        const item = this.inventory.find(i => i.code === itemCode);
        if (!item) return;
        
        const status = this.getStockStatus(item);
        const statusColor = status === 'low' ? 'text-danger' : status === 'out' ? 'text-warning' : 'text-success';
        
        infoDiv.innerHTML = `
            <div class="alert alert-info p-2 mb-0">
                <strong>${item.name}</strong> | 
                Current Stock: <span class="${statusColor} fw-bold">${StockUtils.formatNumber(item.quantity)} ${item.unit}</span> | 
                Min Stock: ${StockUtils.formatNumber(item.minStock)} ${item.unit}
                ${item.lastPrice ? `| Last Price: ${StockUtils.formatCurrency(item.lastPrice, this.settings.currency)}` : ''}
            </div>
        `;
    }

    // Initialize quick actions
    initQuickActions() {
        // Quick stock in
        const quickInBtn = document.getElementById('quickIn');
        if (quickInBtn) {
            quickInBtn.addEventListener('click', () => {
                this.quickTransaction('IN');
            });
        }
        
        // Quick stock out
        const quickOutBtn = document.getElementById('quickOut');
        if (quickOutBtn) {
            quickOutBtn.addEventListener('click', () => {
                this.quickTransaction('OUT');
            });
        }
        
        // Quick return
        const quickReturnBtn = document.getElementById('quickReturn');
        if (quickReturnBtn) {
            quickReturnBtn.addEventListener('click', () => {
                this.quickTransaction('RETURN');
            });
        }
        
        // Quick adjust
        const quickAdjustBtn = document.getElementById('quickAdjust');
        if (quickAdjustBtn) {
            quickAdjustBtn.addEventListener('click', () => {
                this.quickTransaction('ADJUST');
            });
        }
    }

    // Handle transaction form submission
    async handleTransaction() {
        try {
            // Validate form
            if (!StockUtils.validateForm('transactionForm')) {
                return;
            }
            
            // Get form data
            const formData = this.getFormData('transactionForm');
            
            // Find item
            const itemIndex = this.inventory.findIndex(i => i.code === formData.itemCode);
            if (itemIndex === -1) {
                StockUtils.showToast('Item not found!', 'error');
                return;
            }
            
            const item = this.inventory[itemIndex];
            const quantity = parseFloat(formData.quantity);
            const unitPrice = parseFloat(formData.unitPrice) || 0;
            
            // Validate stock availability for OUT transactions
            if (formData.type === 'OUT' && item.quantity < quantity) {
                StockUtils.showToast(`Insufficient stock! Available: ${item.quantity} ${item.unit}`, 'error');
                return;
            }
            
            // Update stock
            if (formData.type === 'IN') {
                this.inventory[itemIndex].quantity += quantity;
            } else if (formData.type === 'OUT') {
                this.inventory[itemIndex].quantity -= quantity;
            } else if (formData.type === 'ADJUST') {
                this.inventory[itemIndex].quantity = quantity;
            }
            
            // Update last price
            if (unitPrice > 0) {
                this.inventory[itemIndex].lastPrice = unitPrice;
            }
            
            // Create transaction record
            const transaction = {
                id: StockUtils.generateId('TRX-'),
                date: StockUtils.getCurrentDateTime().full,
                itemCode: item.code,
                itemName: item.name,
                type: formData.type,
                quantity: quantity,
                unit: item.unit,
                unitPrice: unitPrice,
                totalPrice: quantity * unitPrice,
                remarks: formData.remarks || '',
                referenceNo: formData.referenceNo || '',
                description: formData.description || '',
                user: this.currentUser?.name || 'System'
            };
            
            // Add to transactions
            this.transactions.unshift(transaction);
            
            // Save data
            this.saveData();
            
            // Clear form
            this.resetForm('transactionForm');
            
            // Update displays
            this.updateAllDisplays();
            
            // Show success message
            StockUtils.showToast('Transaction recorded successfully!', 'success');
            
        } catch (error) {
            StockUtils.handleError(error, 'Failed to process transaction');
        }
    }

    // Quick transaction
    quickTransaction(type) {
        const modalContent = `
            <form onsubmit="stockManager.handleQuickTransaction(event, '${type}')">
                <div class="mb-3">
                    <label class="form-label">Item Code</label>
                    <input type="text" id="quickItemCode" class="form-control" placeholder="Enter item code" required>
                </div>
                <div class="mb-3">
                    <label class="form-label">Quantity</label>
                    <input type="number" id="quickQuantity" class="form-control" min="0.01" step="0.01" required>
                </div>
                <div class="mb-3">
                    <label class="form-label">Remarks</label>
                    <input type="text" id="quickRemarks" class="form-control" placeholder="Brief reason">
                </div>
                <div class="d-flex justify-content-end">
                    <button type="submit" class="btn btn-primary">Submit</button>
                </div>
            </form>
        `;
        
        this.showCustomModal(`Quick ${type} Transaction`, modalContent);
    }

    // Handle quick transaction
    async handleQuickTransaction(event, type) {
        event.preventDefault();
        
        try {
            const itemCode = document.getElementById('quickItemCode').value;
            const quantity = parseFloat(document.getElementById('quickQuantity').value);
            const remarks = document.getElementById('quickRemarks').value;
            
            // Find item
            const itemIndex = this.inventory.findIndex(i => i.code === itemCode);
            if (itemIndex === -1) {
                StockUtils.showToast('Item not found!', 'error');
                return;
            }
            
            const item = this.inventory[itemIndex];
            
            // Validate stock availability for OUT transactions
            if (type === 'OUT' && item.quantity < quantity) {
                StockUtils.showToast(`Insufficient stock! Available: ${item.quantity} ${item.unit}`, 'error');
                return;
            }
            
            // Update stock
            switch(type) {
                case 'IN':
                    this.inventory[itemIndex].quantity += quantity;
                    break;
                case 'OUT':
                    this.inventory[itemIndex].quantity -= quantity;
                    break;
                case 'RETURN':
                    this.inventory[itemIndex].quantity += quantity;
                    type = 'IN';
                    break;
                case 'ADJUST':
                    this.inventory[itemIndex].quantity = quantity;
                    break;
                case 'DAMAGE':
                    this.inventory[itemIndex].quantity -= quantity;
                    type = 'DAMAGE';
                    break;
            }
            
            // Create transaction record
            const transaction = {
                id: StockUtils.generateId('TRX-'),
                date: StockUtils.getCurrentDateTime().full,
                itemCode: item.code,
                itemName: item.name,
                type: type,
                quantity: quantity,
                unit: item.unit,
                remarks: remarks || type,
                user: this.currentUser?.name || 'System'
            };
            
            // Add to transactions
            this.transactions.unshift(transaction);
            
            // Save data
            this.saveData();
            
            // Close modal
            this.hideCustomModal();
            
            // Update displays
            this.updateAllDisplays();
            
            // Show success message
            StockUtils.showToast('Quick transaction completed!', 'success');
            
        } catch (error) {
            StockUtils.handleError(error, 'Failed to process quick transaction');
        }
    }

    // Initialize reports
    initReports() {
        this.initReportFilters();
        this.updateReports();
    }

    // Initialize report filters
    initReportFilters() {
        // Date range picker
        const dateFrom = document.getElementById('reportDateFrom');
        const dateTo = document.getElementById('reportDateTo');
        
        if (dateFrom && dateTo) {
            const today = new Date().toISOString().split('T')[0];
            const lastWeek = new Date();
            lastWeek.setDate(lastWeek.getDate() - 7);
            
            dateFrom.value = lastWeek.toISOString().split('T')[0];
            dateTo.value = today;
            
            dateFrom.addEventListener('change', () => this.updateReports());
            dateTo.addEventListener('change', () => this.updateReports());
        }
        
        // Type filter
        const typeFilter = document.getElementById('reportType');
        if (typeFilter) {
            typeFilter.addEventListener('change', () => this.updateReports());
        }
        
        // Item filter
        const itemFilter = document.getElementById('reportItem');
        if (itemFilter) {
            itemFilter.addEventListener('change', () => this.updateReports());
        }
    }

    // Update reports
    updateReports() {
        this.updateTransactionReport();
        this.updateFinancialReport();
        this.updateStockReport();
        this.updateTopItemsReport();
        this.updateUrgentOrders();
    }

    // Update transaction report
    updateTransactionReport() {
        const filteredTransactions = this.filterTransactions();
        const tbody = document.getElementById('transactionReportBody');
        
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        filteredTransactions.forEach(transaction => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${StockUtils.formatDate(transaction.date, 'DD/MM/YYYY HH:mm')}</td>
                <td><strong>${transaction.itemCode}</strong></td>
                <td>${transaction.itemName}</td>
                <td>
                    <span class="badge ${transaction.type === 'IN' || transaction.type === 'ADJUST_IN' ? 'bg-success' : 'bg-danger'}">
                        ${transaction.type}
                    </span>
                </td>
                <td>${StockUtils.formatNumber(transaction.quantity)} ${transaction.unit}</td>
                <td>${transaction.unitPrice ? StockUtils.formatCurrency(transaction.unitPrice, this.settings.currency) : '-'}</td>
                <td>${transaction.remarks}</td>
                <td class="no-print">
                    <button onclick="stockManager.viewTransaction('${transaction.id}')" class="btn btn-sm btn-info">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button onclick="stockManager.deleteTransaction('${transaction.id}')" class="btn btn-sm btn-danger">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
        
        this.updateElement('transactionReportCount', filteredTransactions.length);
    }

    // Filter transactions based on report filters
    filterTransactions() {
        const dateFrom = document.getElementById('reportDateFrom')?.value;
        const dateTo = document.getElementById('reportDateTo')?.value;
        const type = document.getElementById('reportType')?.value;
        const itemCode = document.getElementById('reportItem')?.value;
        
        let filtered = [...this.transactions];
        
        // Filter by date
        if (dateFrom) {
            filtered = filtered.filter(t => {
                const transDate = new Date(t.date).toISOString().split('T')[0];
                return transDate >= dateFrom;
            });
        }
        
        if (dateTo) {
            filtered = filtered.filter(t => {
                const transDate = new Date(t.date).toISOString().split('T')[0];
                return transDate <= dateTo;
            });
        }
        
        // Filter by type
        if (type) {
            if (type === 'IN') {
                filtered = filtered.filter(t => t.type === 'IN' || t.type === 'ADJUST_IN');
            } else if (type === 'OUT') {
                filtered = filtered.filter(t => t.type === 'OUT' || t.type === 'ADJUST_OUT' || t.type === 'DAMAGE');
            } else {
                filtered = filtered.filter(t => t.type === type);
            }
        }
        
        // Filter by item
        if (itemCode) {
            filtered = filtered.filter(t => t.itemCode === itemCode);
        }
        
        return filtered;
    }

    // Update financial report
    updateFinancialReport() {
        // Calculate totals
        const totalPurchase = this.transactions
            .filter(t => t.type === 'IN')
            .reduce((sum, t) => sum + (t.totalPrice || 0), 0);
        
        const totalSale = this.transactions
            .filter(t => t.type === 'OUT' || t.type === 'DAMAGE')
            .reduce((sum, t) => sum + (t.totalPrice || 0), 0);
        
        const currentStockValue = this.calculateTotalStockValue();
        
        // Update UI
        this.updateElement('totalPurchaseValue', StockUtils.formatCurrency(totalPurchase, this.settings.currency));
        this.updateElement('totalSaleValue', StockUtils.formatCurrency(totalSale, this.settings.currency));
        this.updateElement('currentStockValue', StockUtils.formatCurrency(currentStockValue, this.settings.currency));
        this.updateElement('totalTransactions', this.transactions.length);
    }

    // Calculate total stock value
    calculateTotalStockValue() {
        return this.inventory.reduce((sum, item) => {
            const price = item.lastPrice || 0;
            return sum + (item.quantity * price);
        }, 0);
    }

    // Update stock report
    updateStockReport() {
        // This would generate various stock reports
        console.log('Stock report updated');
    }

    // Update top items report
    updateTopItemsReport() {
        const tbody = document.getElementById('topItemsBody');
        if (!tbody) return;
        
        // Calculate item usage statistics
        const itemStats = {};
        
        this.transactions.forEach(transaction => {
            if (transaction.type === 'OUT' || transaction.type === 'DAMAGE') {
                if (!itemStats[transaction.itemCode]) {
                    itemStats[transaction.itemCode] = {
                        name: transaction.itemName,
                        quantity: 0,
                        value: 0
                    };
                }
                itemStats[transaction.itemCode].quantity += transaction.quantity;
                itemStats[transaction.itemCode].value += (transaction.totalPrice || 0);
            }
        });
        
        // Get top 5 items
        const topItems = Object.values(itemStats)
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 5);
        
        tbody.innerHTML = '';
        
        topItems.forEach((item, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${index + 1}. ${item.name}</td>
                <td>${StockUtils.formatNumber(item.quantity)}</td>
                <td>${StockUtils.formatCurrency(item.value, this.settings.currency)}</td>
            `;
            tbody.appendChild(row);
        });
    }

    // Update urgent orders
    updateUrgentOrders() {
        const container = document.getElementById('urgentOrders');
        if (!container) return;
        
        const urgentItems = this.inventory
            .filter(item => item.quantity <= item.minStock)
            .sort((a, b) => a.quantity - b.quantity)
            .slice(0, 5);
        
        container.innerHTML = '';
        
        urgentItems.forEach(item => {
            const shortage = item.minStock - item.quantity;
            const suggestedOrder = Math.max(shortage, item.minStock * 2);
            
            const li = document.createElement('li');
            li.className = 'list-group-item d-flex justify-content-between align-items-center';
            li.innerHTML = `
                <div>
                    <strong>${item.name}</strong><br>
                    <small class="text-muted">Current: ${StockUtils.formatNumber(item.quantity)} ${item.unit}</small>
                </div>
                <div class="text-end">
                    <span class="badge bg-danger">Need ${StockUtils.formatNumber(shortage)} ${item.unit}</span>
                    <br>
                    <button onclick="stockManager.quickOrder('${item.code}', ${suggestedOrder})" class="btn btn-sm btn-success mt-1">
                        <i class="fas fa-shopping-cart"></i> Order
                    </button>
                </div>
            `;
            container.appendChild(li);
        });
    }

    // Initialize settings
    initSettings() {
        this.updateSettingsForm();
        this.setupSettingsForm();
    }

    // Update settings form
    updateSettingsForm() {
        // Populate form with current settings
        Object.keys(this.settings).forEach(key => {
            const element = document.getElementById(`setting_${key}`);
            if (element) {
                if (element.type === 'checkbox') {
                    element.checked = this.settings[key];
                } else {
                    element.value = this.settings[key];
                }
            }
        });
    }

    // Setup settings form
    setupSettingsForm() {
        const form = document.getElementById('settingsForm');
        if (!form) return;
        
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveSettings();
        });
    }

    // Save settings
    saveSettings() {
        const form = document.getElementById('settingsForm');
        if (!form) return;
        
        const formData = new FormData(form);
        const newSettings = {};
        
        formData.forEach((value, key) => {
            // Remove 'setting_' prefix
            const settingKey = key.replace('setting_', '');
            
            // Handle different input types
            const element = document.getElementById(key);
            if (element.type === 'checkbox') {
                newSettings[settingKey] = element.checked;
            } else if (element.type === 'number') {
                newSettings[settingKey] = parseFloat(value);
            } else {
                newSettings[settingKey] = value;
            }
        });
        
        // Update settings
        this.settings = { ...this.settings, ...newSettings };
        
        // Save to storage
        this.saveData();
        
        // Update application with new settings
        this.applySettings();
        
        // Show success message
        StockUtils.showToast('Settings saved successfully!', 'success');
    }

    // Apply settings
    applySettings() {
        // Update currency display
        this.updateAllDisplays();
        
        // Update auto-save
        if (this.settings.autoSave) {
            this.startAutoSave();
        } else {
            this.stopAutoSave();
        }
        
        // Update theme
        if (this.settings.theme === 'dark') {
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Export buttons
        const exportStockBtn = document.getElementById('exportStock');
        if (exportStockBtn) {
            exportStockBtn.addEventListener('click', () => this.exportStock());
        }
        
        const exportHistoryBtn = document.getElementById('exportHistory');
        if (exportHistoryBtn) {
            exportHistoryBtn.addEventListener('click', () => this.exportHistory());
        }
        
        const exportAllBtn = document.getElementById('exportAll');
        if (exportAllBtn) {
            exportAllBtn.addEventListener('click', () => this.exportAll());
        }
        
        // Import buttons
        const importBtn = document.getElementById('importData');
        if (importBtn) {
            importBtn.addEventListener('click', () => this.showImportModal());
        }
        
        // Backup buttons
        const backupBtn = document.getElementById('backupData');
        if (backupBtn) {
            backupBtn.addEventListener('click', () => this.backupData());
        }
        
        const restoreBtn = document.getElementById('restoreData');
        if (restoreBtn) {
            restoreBtn.addEventListener('click', () => this.showRestoreModal());
        }
        
        // Clear data button
        const clearBtn = document.getElementById('clearData');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => this.clearData());
        }
        
        // Print buttons
        const printBtn = document.getElementById('printReport');
        if (printBtn) {
            printBtn.addEventListener('click', () => this.printReport());
        }
        
        // Help button
        const helpBtn = document.getElementById('showHelp');
        if (helpBtn) {
            helpBtn.addEventListener('click', () => this.showHelp());
        }
    }

    // Export stock data
    exportStock() {
        const data = this.inventory.map(item => ({
            'Item Code': item.code,
            'Item Name': item.name,
            'Category': item.category,
            'Unit': item.unit,
            'Current Stock': item.quantity,
            'Min Stock': item.minStock,
            'Max Stock': item.maxStock || '',
            'Last Price': item.lastPrice || '',
            'Description': item.description || ''
        }));
        
        StockUtils.exportToExcel(data, `stock_report_${new Date().toISOString().split('T')[0]}.xlsx`);
    }

    // Export transaction history
    exportHistory() {
        const data = this.transactions.map(transaction => ({
            'Date': StockUtils.formatDate(transaction.date, 'DD/MM/YYYY HH:mm'),
            'Item Code': transaction.itemCode,
            'Item Name': transaction.itemName,
            'Type': transaction.type,
            'Quantity': transaction.quantity,
            'Unit': transaction.unit,
            'Unit Price': transaction.unitPrice || '',
            'Total Price': transaction.totalPrice || '',
            'Remarks': transaction.remarks,
            'Reference': transaction.referenceNo || ''
        }));
        
        StockUtils.exportToExcel(data, `transaction_history_${new Date().toISOString().split('T')[0]}.xlsx`);
    }

    // Export all data
    exportAll() {
        const allData = {
            inventory: this.inventory,
            transactions: this.transactions,
            settings: this.settings,
            exportDate: new Date().toISOString()
        };
        
        StockUtils.exportToJSON(allData, `stock_backup_${new Date().toISOString().split('T')[0]}.json`);
    }

    // Show import modal
    showImportModal() {
        const modalContent = `
            <div class="mb-3">
                <label class="form-label">Select file to import</label>
                <input type="file" id="importFile" class="form-control" accept=".xlsx,.xls,.json,.csv">
            </div>
            <div class="alert alert-info">
                <small>Supported formats: Excel (.xlsx, .xls), JSON (.json), CSV (.csv)</small>
            </div>
            <div class="d-flex justify-content-end">
                <button onclick="stockManager.importData()" class="btn btn-primary">Import</button>
            </div>
        `;
        
        this.showCustomModal('Import Data', modalContent);
    }

    // Import data
    async importData() {
        const fileInput = document.getElementById('importFile');
        if (!fileInput || !fileInput.files.length) {
            StockUtils.showToast('Please select a file!', 'error');
            return;
        }
        
        const file = fileInput.files[0];
        const fileName = file.name.toLowerCase();
        
        try {
            let importedData;
            
            if (fileName.endsWith('.json')) {
                importedData = await StockUtils.importFromJSON(file);
            } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
                importedData = await StockUtils.importFromExcel(file);
            } else if (fileName.endsWith('.csv')) {
                // Handle CSV import
                const text = await StockUtils.readFile(file);
                importedData = this.parseCSV(text);
            } else {
                StockUtils.showToast('Unsupported file format!', 'error');
                return;
            }
            
            // Process imported data
            this.processImportedData(importedData, fileName);
            
            // Close modal
            this.hideCustomModal();
            
        } catch (error) {
            StockUtils.handleError(error, 'Failed to import data');
        }
    }

    // Process imported data
    processImportedData(data, fileName) {
        if (fileName.endsWith('.json')) {
            // JSON backup file
            if (data.inventory && Array.isArray(data.inventory)) {
                this.inventory = data.inventory;
                this.transactions = data.transactions || [];
                this.settings = data.settings || this.getDefaultSettings();
                
                this.saveData();
                this.updateAllDisplays();
                
                StockUtils.showToast('Data imported successfully from backup!', 'success');
            }
        } else {
            // Excel/CSV file (assume inventory data)
            const newItems = data.map(row => ({
                code: row['Item Code'] || row['Code'] || StockUtils.generateId('ITEM-'),
                name: row['Item Name'] || row['Name'] || '',
                category: row['Category'] || this.settings.defaultCategory,
                unit: row['Unit'] || this.settings.defaultUnit,
                quantity: parseFloat(row['Current Stock'] || row['Stock'] || 0),
                minStock: parseFloat(row['Min Stock'] || row['Minimum'] || 5),
                maxStock: row['Max Stock'] ? parseFloat(row['Max Stock']) : null,
                lastPrice: row['Last Price'] ? parseFloat(row['Last Price']) : null,
                description: row['Description'] || ''
            }));
            
            // Add new items to inventory
            newItems.forEach(newItem => {
                const existingIndex = this.inventory.findIndex(item => item.code === newItem.code);
                if (existingIndex === -1) {
                    this.inventory.push(newItem);
                }
            });
            
            this.saveData();
            this.updateAllDisplays();
            
            StockUtils.showToast(`${newItems.length} items imported successfully!`, 'success');
        }
    }

    // Parse CSV text
    parseCSV(text) {
        const lines = text.split('\n');
        const headers = lines[0].split(',').map(h => h.trim());
        
        return lines.slice(1).map(line => {
            const values = line.split(',').map(v => v.trim());
            const row = {};
            headers.forEach((header, index) => {
                row[header] = values[index] || '';
            });
            return row;
        });
    }

    // Backup data
    backupData() {
        const backup = {
            inventory: this.inventory,
            transactions: this.transactions,
            settings: this.settings,
            backupDate: new Date().toISOString(),
            version: '1.0'
        };
        
        StockUtils.exportToJSON(backup, `stock_backup_${new Date().toISOString().split('T')[0]}.json`);
    }

    // Show restore modal
    showRestoreModal() {
        const modalContent = `
            <div class="mb-3">
                <label class="form-label">Select backup file (.json)</label>
                <input type="file" id="restoreFile" class="form-control" accept=".json">
            </div>
            <div class="alert alert-warning">
                <i class="fas fa-exclamation-triangle me-2"></i>
                Warning: Restoring will replace all current data!
            </div>
            <div class="d-flex justify-content-end">
                <button onclick="stockManager.restoreData()" class="btn btn-primary">Restore</button>
            </div>
        `;
        
        this.showCustomModal('Restore Backup', modalContent);
    }

    // Restore data
    async restoreData() {
        const fileInput = document.getElementById('restoreFile');
        if (!fileInput || !fileInput.files.length) {
            StockUtils.showToast('Please select a backup file!', 'error');
            return;
        }
        
        if (!confirm('Are you sure? This will replace all current data.')) {
            return;
        }
        
        try {
            const data = await StockUtils.importFromJSON(fileInput.files[0]);
            
            // Validate backup data
            if (!data.inventory || !Array.isArray(data.inventory)) {
                throw new Error('Invalid backup file format');
            }
            
            // Restore data
            this.inventory = data.inventory;
            this.transactions = data.transactions || [];
            this.settings = data.settings || this.getDefaultSettings();
            
            this.saveData();
            this.updateAllDisplays();
            
            // Close modal
            this.hideCustomModal();
            
            StockUtils.showToast('Data restored successfully!', 'success');
            
        } catch (error) {
            StockUtils.handleError(error, 'Failed to restore data');
        }
    }

    // Clear data
    clearData() {
        if (!confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
            return;
        }
        
        if (!confirm('Type "DELETE ALL" to confirm:')) {
            return;
        }
        
        const confirmation = prompt('Type "DELETE ALL" to confirm:');
        if (confirmation !== 'DELETE ALL') {
            StockUtils.showToast('Clear data cancelled!', 'warning');
            return;
        }
        
        // Clear all data
        this.inventory = [];
        this.transactions = [];
        this.categories = [];
        
        // Reset to default settings
        this.settings = this.getDefaultSettings();
        
        this.saveData();
        this.updateAllDisplays();
        
        StockUtils.showToast('All data cleared successfully!', 'success');
    }

    // Print report
    printReport() {
        window.print();
    }

    // Show help
    showHelp() {
        const modalContent = `
            <div class="mb-3">
                <h5>Stock Management System Help</h5>
                <hr>
            </div>
            
            <div class="accordion" id="helpAccordion">
                <div class="accordion-item">
                    <h2 class="accordion-header">
                        <button class="accordion-button" type="button" data-bs-toggle="collapse" data-bs-target="#helpBasic">
                            Basic Usage
                        </button>
                    </h2>
                    <div id="helpBasic" class="accordion-collapse collapse show" data-bs-parent="#helpAccordion">
                        <div class="accordion-body">
                            <ul>
                                <li><strong>Dashboard:</strong> View stock statistics and alerts</li>
                                <li><strong>Inventory:</strong> Manage all items in stock</li>
                                <li><strong>Transactions:</strong> Record stock in/out movements</li>
                                <li><strong>Reports:</strong> Generate various reports and analysis</li>
                                <li><strong>Settings:</strong> Configure system preferences</li>
                            </ul>
                        </div>
                    </div>
                </div>
                
                <div class="accordion-item">
                    <h2 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#helpFeatures">
                            Key Features
                        </button>
                    </h2>
                    <div id="helpFeatures" class="accordion-collapse collapse" data-bs-parent="#helpAccordion">
                        <div class="accordion-body">
                            <ul>
                                <li>Real-time stock tracking</li>
                                <li>Low stock alerts and notifications</li>
                                <li>Multiple transaction types (IN, OUT, RETURN, ADJUST, DAMAGE)</li>
                                <li>Excel import/export functionality</li>
                                <li>Data backup and restore</li>
                                <li>Detailed reporting and analytics</li>
                                <li>Mobile-responsive design</li>
                            </ul>
                        </div>
                    </div>
                </div>
                
                <div class="accordion-item">
                    <h2 class="accordion-header">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#helpTips">
                            Quick Tips
                        </button>
                    </h2>
                    <div id="helpTips" class="accordion-collapse collapse" data-bs-parent="#helpAccordion">
                        <div class="accordion-body">
                            <ul>
                                <li>Use consistent item codes for easy searching</li>
                                <li>Set appropriate minimum stock levels for each item</li>
                                <li>Regularly backup your data</li>
                                <li>Use the quick actions for common transactions</li>
                                <li>Export reports regularly for record keeping</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="alert alert-info mt-3">
                <h6><i class="fas fa-headset me-2"></i>Need Help?</h6>
                <small>Contact: support@stockmanagement.com | Hotline: 09678-123456</small>
            </div>
        `;
        
        this.showCustomModal('Help & Documentation', modalContent, 'modal-lg');
    }

    // Start auto-save
    startAutoSave() {
        this.autoSaveInterval = setInterval(() => {
            this.saveData();
            console.log('Auto-saved at:', new Date().toLocaleTimeString());
        }, 60000); // Save every minute
    }

    // Stop auto-save
    stopAutoSave() {
        if (this.autoSaveInterval) {
            clearInterval(this.autoSaveInterval);
        }
    }

    // Start low stock check
    startLowStockCheck() {
        this.lowStockCheckInterval = setInterval(() => {
            const lowStockItems = this.inventory.filter(item => item.quantity <= item.minStock);
            if (lowStockItems.length > 0) {
                console.log(`Low stock alert: ${lowStockItems.length} items need attention`);
                
                // Show notification if enabled
                if (this.settings.notifications && document.visibilityState === 'visible') {
                    StockUtils.showToast(`${lowStockItems.length} items have low stock!`, 'warning');
                }
            }
        }, 300000); // Check every 5 minutes
    }

    // Stop low stock check
    stopLowStockCheck() {
        if (this.lowStockCheckInterval) {
            clearInterval(this.lowStockCheckInterval);
        }
    }

    // Get form data
    getFormData(formId) {
        const form = document.getElementById(formId);
        if (!form) return {};
        
        const formData = new FormData(form);
        const data = {};
        
        formData.forEach((value, key) => {
            data[key] = value;
        });
        
        return data;
    }

    // Reset form
    resetForm(formId) {
        const form = document.getElementById(formId);
        if (form) {
            form.reset();
            
            // Clear dynamic content
            const itemInfo = document.getElementById('itemInfo');
            if (itemInfo) {
                itemInfo.innerHTML = '';
            }
        }
    }

    // Update element content
    updateElement(elementId, content) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = content;
        }
    }

    // Get stock status
    getStockStatus(item) {
        if (item.quantity <= 0) return 'out';
        if (item.quantity <= item.minStock) return 'low';
        return 'sufficient';
    }

    // Get status badge HTML
    getStatusBadge(status) {
        switch(status) {
            case 'sufficient':
                return '<span class="badge bg-success">Sufficient</span>';
            case 'low':
                return '<span class="badge bg-warning text-dark">Low Stock</span>';
            case 'out':
                return '<span class="badge bg-danger">Out of Stock</span>';
            default:
                return '<span class="badge bg-secondary">Unknown</span>';
        }
    }

    // Show custom modal
    showCustomModal(title, content, size = '') {
        const modalDiv = document.createElement('div');
        modalDiv.className = `modal fade${size ? ' ' + size : ''}`;
        modalDiv.id = 'customModal';
        modalDiv.tabIndex = '-1';
        
        modalDiv.innerHTML = `
            <div class="modal-dialog ${size.includes('modal-') ? size : ''}">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">${title}</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        ${content}
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modalDiv);
        const modal = new bootstrap.Modal(modalDiv);
        modal.show();
        
        modalDiv.addEventListener('hidden.bs.modal', function () {
            modalDiv.remove();
        });
    }

    // Hide custom modal
    hideCustomModal() {
        const modal = bootstrap.Modal.getInstance(document.getElementById('customModal'));
        if (modal) {
            modal.hide();
        }
    }

    // Update all displays
    updateAllDisplays() {
        this.updateStatistics();
        this.updateInventoryTable();
        this.updateRecentTransactions();
        this.updateLowStockAlerts();
        this.updateItemSelect();
        this.updateReports();
        
        // Update charts if they exist
        if (this.charts.stockChart) {
            this.charts.stockChart.destroy();
            const stockCtx = document.getElementById('stockChart');
            if (stockCtx) {
                this.charts.stockChart = this.createStockChart(stockCtx);
            }
        }
        
        if (this.charts.trendChart) {
            this.charts.trendChart.destroy();
            const trendCtx = document.getElementById('trendChart');
            if (trendCtx) {
                this.charts.trendChart = this.createTrendChart(trendCtx);
            }
        }
    }

    // Initialize sample data
    initializeSampleData() {
        if (this.inventory.length === 0) {
            this.inventory = [
                {
                    code: 'ELEC-001',
                    name: '8 Pin Relay',
                    category: 'Electrical',
                    unit: 'Pcs',
                    quantity: 12,
                    minStock: 5,
                    maxStock: 50,
                    lastPrice: 150,
                    description: 'General purpose relay'
                },
                {
                    code: 'MECH-001',
                    name: 'Bearing 6205',
                    category: 'Mechanical',
                    unit: 'Pcs',
                    quantity: 25,
                    minStock: 10,
                    maxStock: 100,
                    lastPrice: 180,
                    description: 'Standard size bearing'
                },
                {
                    code: 'PIPE-001',
                    name: 'PVC Pipe 1 Inch',
                    category: 'Plumbing',
                    unit: 'Meter',
                    quantity: 120,
                    minStock: 50,
                    maxStock: 500,
                    lastPrice: 85,
                    description: 'Standard quality PVC pipe'
                },
                {
                    code: 'TOOL-001',
                    name: 'Screw Driver Set',
                    category: 'Tools',
                    unit: 'Set',
                    quantity: 2,
                    minStock: 3,
                    maxStock: 20,
                    lastPrice: 450,
                    description: 'Various size screw drivers'
                }
            ];
            
            this.saveData();
            StockUtils.showToast('Sample data loaded successfully!', 'info');
        }
    }

    // Item management methods
    viewItem(itemCode) {
        const item = this.inventory.find(i => i.code === itemCode);
        if (!item) return;
        
        const modalContent = `
            <div class="row">
                <div class="col-md-6">
                    <h5>${item.name}</h5>
                    <p><strong>Code:</strong> ${item.code}</p>
                    <p><strong>Category:</strong> ${item.category}</p>
                    <p><strong>Unit:</strong> ${item.unit}</p>
                    <p><strong>Min Stock:</strong> ${StockUtils.formatNumber(item.minStock)} ${item.unit}</p>
                    ${item.maxStock ? `<p><strong>Max Stock:</strong> ${StockUtils.formatNumber(item.maxStock)} ${item.unit}</p>` : ''}
                    ${item.lastPrice ? `<p><strong>Last Price:</strong> ${StockUtils.formatCurrency(item.lastPrice, this.settings.currency)}</p>` : ''}
                </div>
                <div class="col-md-6">
                    <div class="card">
                        <div class="card-body text-center">
                            <h3 class="${this.getStockStatus(item) === 'low' ? 'text-danger' : this.getStockStatus(item) === 'out' ? 'text-warning' : 'text-success'}">
                                ${StockUtils.formatNumber(item.quantity)} ${item.unit}
                            </h3>
                            <p>Current Stock</p>
                            <div class="progress" style="height: 20px;">
                                <div class="progress-bar ${this.getStockStatus(item) === 'low' ? 'bg-danger' : this.getStockStatus(item) === 'out' ? 'bg-warning' : 'bg-success'}" 
                                     style="width: ${Math.min((item.quantity / (item.maxStock || item.minStock * 3)) * 100, 100)}%">
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            ${item.description ? `<hr><p><strong>Description:</strong><br>${item.description}</p>` : ''}
            <hr>
            <div class="text-end">
                <button onclick="stockManager.editItem