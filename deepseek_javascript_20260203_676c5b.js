// Utility Functions for Stock Management System

class StockUtils {
    // Format currency
    static formatCurrency(amount, currency = '৳') {
        if (isNaN(amount)) amount = 0;
        return `${currency} ${parseFloat(amount).toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,')}`;
    }

    // Format number with decimals
    static formatNumber(num, decimals = 2) {
        if (isNaN(num)) num = 0;
        return parseFloat(num).toFixed(decimals);
    }

    // Generate unique ID
    static generateId(prefix = '') {
        return prefix + Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // Get current date time
    static getCurrentDateTime() {
        const now = new Date();
        return {
            date: now.toISOString().split('T')[0],
            time: now.toTimeString().split(' ')[0],
            full: now.toISOString(),
            display: now.toLocaleString()
        };
    }

    // Validate email
    static validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    // Validate phone number
    static validatePhone(phone) {
        const re = /^[0-9]{10,15}$/;
        return re.test(phone);
    }

    // Validate item code
    static validateItemCode(code) {
        const re = /^[A-Za-z0-9\-_]+$/;
        return re.test(code);
    }

    // Validate quantity
    static validateQuantity(qty) {
        return !isNaN(qty) && qty >= 0;
    }

    // Validate price
    static validatePrice(price) {
        return !isNaN(price) && price >= 0;
    }

    // Deep clone object
    static deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    // Debounce function
    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Throttle function
    static throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    // Local storage operations
    static getFromStorage(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return defaultValue;
        }
    }

    static saveToStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            return false;
        }
    }

    static removeFromStorage(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Error removing from localStorage:', error);
            return false;
        }
    }

    // File operations
    static downloadFile(filename, content, type = 'text/plain') {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    static readFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(e);
            reader.readAsText(file);
        });
    }

    // Array operations
    static sortArray(array, key, order = 'asc') {
        return array.sort((a, b) => {
            let valA = a[key];
            let valB = b[key];

            // Handle dates
            if (key.includes('date') || key.includes('Date')) {
                valA = new Date(valA);
                valB = new Date(valB);
            }

            if (order === 'asc') {
                return valA > valB ? 1 : valA < valB ? -1 : 0;
            } else {
                return valA < valB ? 1 : valA > valB ? -1 : 0;
            }
        });
    }

    static filterArray(array, filters) {
        return array.filter(item => {
            return Object.entries(filters).every(([key, value]) => {
                if (!value) return true;
                
                const itemValue = item[key];
                if (typeof itemValue === 'string') {
                    return itemValue.toLowerCase().includes(value.toLowerCase());
                } else if (typeof itemValue === 'number') {
                    return itemValue.toString().includes(value);
                }
                return false;
            });
        });
    }

    static paginateArray(array, page, pageSize) {
        const start = (page - 1) * pageSize;
        const end = start + pageSize;
        return {
            data: array.slice(start, end),
            total: array.length,
            page: page,
            pageSize: pageSize,
            totalPages: Math.ceil(array.length / pageSize)
        };
    }

    // Date operations
    static formatDate(date, format = 'DD/MM/YYYY') {
        const d = new Date(date);
        const day = d.getDate().toString().padStart(2, '0');
        const month = (d.getMonth() + 1).toString().padStart(2, '0');
        const year = d.getFullYear();
        const hours = d.getHours().toString().padStart(2, '0');
        const minutes = d.getMinutes().toString().padStart(2, '0');
        const seconds = d.getSeconds().toString().padStart(2, '0');

        const formats = {
            'DD/MM/YYYY': `${day}/${month}/${year}`,
            'MM/DD/YYYY': `${month}/${day}/${year}`,
            'YYYY-MM-DD': `${year}-${month}-${day}`,
            'DD-MM-YYYY': `${day}-${month}-${year}`,
            'DD/MM/YYYY HH:mm': `${day}/${month}/${year} ${hours}:${minutes}`,
            'DD/MM/YYYY HH:mm:ss': `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`,
            'YYYY-MM-DD HH:mm:ss': `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
        };

        return formats[format] || d.toLocaleDateString();
    }

    static getDateRange(days = 7) {
        const end = new Date();
        const start = new Date();
        start.setDate(start.getDate() - days);
        return { start, end };
    }

    static isDateInRange(date, startDate, endDate) {
        const d = new Date(date);
        const start = new Date(startDate);
        const end = new Date(endDate);
        return d >= start && d <= end;
    }

    // Number operations
    static roundToDecimal(num, decimals = 2) {
        const factor = Math.pow(10, decimals);
        return Math.round(num * factor) / factor;
    }

    static calculatePercentage(part, total) {
        if (total === 0) return 0;
        return (part / total) * 100;
    }

    static generateRandomNumber(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // String operations
    static truncateString(str, length = 50) {
        if (str.length <= length) return str;
        return str.substring(0, length) + '...';
    }

    static capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    }

    static toCamelCase(str) {
        return str.replace(/[-_\s]+(.)?/g, (_, c) => c ? c.toUpperCase() : '');
    }

    static toSnakeCase(str) {
        return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
    }

    // Object operations
    static mergeObjects(obj1, obj2) {
        return { ...obj1, ...obj2 };
    }

    static isEmptyObject(obj) {
        return Object.keys(obj).length === 0;
    }

    static objectToArray(obj) {
        return Object.entries(obj).map(([key, value]) => ({ key, value }));
    }

    // DOM operations
    static showLoading(element) {
        if (element) {
            element.innerHTML = '<div class="loading-spinner"></div>';
        }
    }

    static hideLoading(element, originalContent) {
        if (element && originalContent) {
            element.innerHTML = originalContent;
        }
    }

    static scrollToElement(elementId, offset = 100) {
        const element = document.getElementById(elementId);
        if (element) {
            const elementPosition = element.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - offset;

            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
        }
    }

    static copyToClipboard(text) {
        navigator.clipboard.writeText(text)
            .then(() => {
                this.showToast('Copied to clipboard!', 'success');
            })
            .catch(err => {
                console.error('Failed to copy: ', err);
                this.showToast('Failed to copy!', 'error');
            });
    }

    // Toast notifications
    static showToast(message, type = 'info', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `toast align-items-center text-white bg-${type} border-0`;
        toast.setAttribute('role', 'alert');
        toast.setAttribute('aria-live', 'assertive');
        toast.setAttribute('aria-atomic', 'true');
        
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">
                    <i class="fas fa-${this.getToastIcon(type)} me-2"></i>
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;
        
        const container = document.getElementById('toast-container') || this.createToastContainer();
        container.appendChild(toast);
        
        const bsToast = new bootstrap.Toast(toast, { delay: duration });
        bsToast.show();
        
        toast.addEventListener('hidden.bs.toast', function () {
            toast.remove();
        });
    }

    static getToastIcon(type) {
        const icons = {
            'success': 'check-circle',
            'error': 'exclamation-circle',
            'warning': 'exclamation-triangle',
            'info': 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    static createToastContainer() {
        const container = document.createElement('div');
        container.id = 'toast-container';
        container.setAttribute('aria-live', 'polite');
        container.setAttribute('aria-atomic', 'true');
        container.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 9999;';
        document.body.appendChild(container);
        return container;
    }

    // Modal operations
    static showModal(modalId) {
        const modal = new bootstrap.Modal(document.getElementById(modalId));
        modal.show();
    }

    static hideModal(modalId) {
        const modal = bootstrap.Modal.getInstance(document.getElementById(modalId));
        if (modal) {
            modal.hide();
        }
    }

    // Validation
    static validateForm(formId) {
        const form = document.getElementById(formId);
        if (!form) return false;

        const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
        let isValid = true;
        const errors = [];

        inputs.forEach(input => {
            if (!input.value.trim()) {
                isValid = false;
                input.classList.add('is-invalid');
                errors.push(`${input.previousElementSibling?.textContent || input.name} is required`);
            } else {
                input.classList.remove('is-invalid');
                
                // Additional validations
                if (input.type === 'email' && !this.validateEmail(input.value)) {
                    isValid = false;
                    input.classList.add('is-invalid');
                    errors.push('Invalid email address');
                }
                
                if (input.type === 'number' && input.min && parseFloat(input.value) < parseFloat(input.min)) {
                    isValid = false;
                    input.classList.add('is-invalid');
                    errors.push(`Minimum value is ${input.min}`);
                }
                
                if (input.type === 'number' && input.max && parseFloat(input.value) > parseFloat(input.max)) {
                    isValid = false;
                    input.classList.add('is-invalid');
                    errors.push(`Maximum value is ${input.max}`);
                }
            }
        });

        if (!isValid && errors.length > 0) {
            this.showToast(errors[0], 'error');
        }

        return isValid;
    }

    // Export data
    static exportToExcel(data, filename = 'export.xlsx') {
        try {
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
            XLSX.writeFile(wb, filename);
            this.showToast('File exported successfully!', 'success');
            return true;
        } catch (error) {
            console.error('Export error:', error);
            this.showToast('Export failed!', 'error');
            return false;
        }
    }

    static exportToJSON(data, filename = 'data.json') {
        try {
            const jsonStr = JSON.stringify(data, null, 2);
            this.downloadFile(filename, jsonStr, 'application/json');
            this.showToast('JSON exported successfully!', 'success');
            return true;
        } catch (error) {
            console.error('JSON export error:', error);
            this.showToast('Export failed!', 'error');
            return false;
        }
    }

    static exportToCSV(data, filename = 'data.csv') {
        try {
            const headers = Object.keys(data[0] || {});
            const csvRows = [
                headers.join(','),
                ...data.map(row => headers.map(header => JSON.stringify(row[header] || '')).join(','))
            ];
            const csvString = csvRows.join('\n');
            this.downloadFile(filename, csvString, 'text/csv');
            this.showToast('CSV exported successfully!', 'success');
            return true;
        } catch (error) {
            console.error('CSV export error:', error);
            this.showToast('Export failed!', 'error');
            return false;
        }
    }

    // Import data
    static importFromExcel(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                    const jsonData = XLSX.utils.sheet_to_json(firstSheet);
                    resolve(jsonData);
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = (error) => reject(error);
            reader.readAsArrayBuffer(file);
        });
    }

    static importFromJSON(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const jsonData = JSON.parse(e.target.result);
                    resolve(jsonData);
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = (error) => reject(error);
            reader.readAsText(file);
        });
    }

    // Chart utilities
    static createChart(ctx, type, data, options) {
        return new Chart(ctx, {
            type: type,
            data: data,
            options: options
        });
    }

    static destroyChart(chart) {
        if (chart) {
            chart.destroy();
        }
    }

    // Search and filter
    static searchTable(tableId, searchTerm) {
        const table = document.getElementById(tableId);
        if (!table) return;

        const rows = table.getElementsByTagName('tr');
        const searchTermLower = searchTerm.toLowerCase();

        for (let i = 1; i < rows.length; i++) {
            const cells = rows[i].getElementsByTagName('td');
            let found = false;

            for (let j = 0; j < cells.length; j++) {
                const cellText = cells[j].textContent || cells[j].innerText;
                if (cellText.toLowerCase().includes(searchTermLower)) {
                    found = true;
                    break;
                }
            }

            rows[i].style.display = found ? '' : 'none';
        }
    }

    // Performance monitoring
    static measurePerformance(name, func) {
        const start = performance.now();
        const result = func();
        const end = performance.now();
        console.log(`${name} took ${(end - start).toFixed(2)}ms`);
        return result;
    }

    // Error handling
    static handleError(error, userMessage = 'An error occurred') {
        console.error('Error:', error);
        this.showToast(userMessage, 'error');
        
        // Log error for debugging
        if (typeof Sentry !== 'undefined') {
            Sentry.captureException(error);
        }
    }

    // Security
    static sanitizeInput(input) {
        if (typeof input !== 'string') return input;
        
        // Remove potentially dangerous characters
        return input
            .replace(/[<>]/g, '') // Remove < and >
            .replace(/javascript:/gi, '') // Remove javascript:
            .replace(/on\w+=/gi, ''); // Remove event handlers
    }

    // Pagination
    static createPagination(totalItems, itemsPerPage, currentPage, onPageChange) {
        const totalPages = Math.ceil(totalItems / itemsPerPage);
        const pagination = document.createElement('nav');
        pagination.setAttribute('aria-label', 'Page navigation');
        
        const ul = document.createElement('ul');
        ul.className = 'pagination justify-content-center';
        
        // Previous button
        const prevLi = document.createElement('li');
        prevLi.className = `page-item ${currentPage === 1 ? 'disabled' : ''}`;
        const prevLink = document.createElement('a');
        prevLink.className = 'page-link';
        prevLink.href = '#';
        prevLink.innerHTML = '&laquo; Previous';
        prevLink.addEventListener('click', (e) => {
            e.preventDefault();
            if (currentPage > 1) {
                onPageChange(currentPage - 1);
            }
        });
        prevLi.appendChild(prevLink);
        ul.appendChild(prevLi);
        
        // Page numbers
        for (let i = 1; i <= totalPages; i++) {
            const li = document.createElement('li');
            li.className = `page-item ${i === currentPage ? 'active' : ''}`;
            const link = document.createElement('a');
            link.className = 'page-link';
            link.href = '#';
            link.textContent = i;
            link.addEventListener('click', (e) => {
                e.preventDefault();
                onPageChange(i);
            });
            li.appendChild(link);
            ul.appendChild(li);
        }
        
        // Next button
        const nextLi = document.createElement('li');
        nextLi.className = `page-item ${currentPage === totalPages ? 'disabled' : ''}`;
        const nextLink = document.createElement('a');
        nextLink.className = 'page-link';
        nextLink.href = '#';
        nextLink.innerHTML = 'Next &raquo;';
        nextLink.addEventListener('click', (e) => {
            e.preventDefault();
            if (currentPage < totalPages) {
                onPageChange(currentPage + 1);
            }
        });
        nextLi.appendChild(nextLink);
        ul.appendChild(nextLi);
        
        pagination.appendChild(ul);
        return pagination;
    }

    // Formatting utilities
    static formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    static formatDuration(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        
        if (hours > 0) {
            return `${hours}h ${minutes}m ${secs}s`;
        } else if (minutes > 0) {
            return `${minutes}m ${secs}s`;
        } else {
            return `${secs}s`;
        }
    }

    // Color utilities
    static getStatusColor(status) {
        const colors = {
            'active': 'success',
            'inactive': 'secondary',
            'pending': 'warning',
            'approved': 'success',
            'rejected': 'danger',
            'completed': 'success',
            'processing': 'info',
            'cancelled': 'danger'
        };
        return colors[status.toLowerCase()] || 'secondary';
    }

    static getStockStatusColor(qty, min) {
        if (qty <= 0) return 'danger';
        if (qty <= min) return 'warning';
        return 'success';
    }

    // Data transformation
    static groupBy(array, key) {
        return array.reduce((result, item) => {
            const groupKey = item[key];
            if (!result[groupKey]) {
                result[groupKey] = [];
            }
            result[groupKey].push(item);
            return result;
        }, {});
    }

    static sumBy(array, key) {
        return array.reduce((sum, item) => sum + (parseFloat(item[key]) || 0), 0);
    }

    static averageBy(array, key) {
        if (array.length === 0) return 0;
        const sum = this.sumBy(array, key);
        return sum / array.length;
    }

    // Cache management
    static cache = new Map();

    static setCache(key, value, ttl = 300000) { // 5 minutes default
        this.cache.set(key, {
            value: value,
            expiry: Date.now() + ttl
        });
    }

    static getCache(key) {
        const item = this.cache.get(key);
        if (!item) return null;
        
        if (Date.now() > item.expiry) {
            this.cache.delete(key);
            return null;
        }
        
        return item.value;
    }

    static clearCache(key = null) {
        if (key) {
            this.cache.delete(key);
        } else {
            this.cache.clear();
        }
    }

    // Network utilities
    static isOnline() {
        return navigator.onLine;
    }

    static checkNetworkStatus() {
        return this.isOnline() ? 'online' : 'offline';
    }

    // Time utilities
    static getRelativeTime(date) {
        const now = new Date();
        const diff = now - new Date(date);
        
        const minute = 60 * 1000;
        const hour = minute * 60;
        const day = hour * 24;
        const week = day * 7;
        const month = day * 30;
        const year = day * 365;
        
        if (diff < minute) return 'just now';
        if (diff < hour) return `${Math.floor(diff / minute)} minutes ago`;
        if (diff < day) return `${Math.floor(diff / hour)} hours ago`;
        if (diff < week) return `${Math.floor(diff / day)} days ago`;
        if (diff < month) return `${Math.floor(diff / week)} weeks ago`;
        if (diff < year) return `${Math.floor(diff / month)} months ago`;
        return `${Math.floor(diff / year)} years ago`;
    }

    // Export as global utility
    static init() {
        // Create toast container if it doesn't exist
        if (!document.getElementById('toast-container')) {
            this.createToastContainer();
        }
        
        // Add global error handler
        window.addEventListener('error', (event) => {
            this.handleError(event.error, 'An unexpected error occurred');
        });
        
        // Add unhandled rejection handler
        window.addEventListener('unhandledrejection', (event) => {
            this.handleError(event.reason, 'A promise was rejected');
        });
    }
}

// Initialize utilities
StockUtils.init();

// Export as global
window.StockUtils = StockUtils;