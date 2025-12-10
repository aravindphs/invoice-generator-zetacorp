// Initial data
let items = [
    { description: 'Web Development Services', qty: 1, price: 1000 },
    { description: 'Hosting Setup', qty: 1, price: 150 }
];

// DOM Elements
const form = document.getElementById('invoiceForm');
const itemsContainer = document.getElementById('itemsContainer');
const addItemBtn = document.getElementById('addItemBtn');
const downloadPdfBtn = document.getElementById('downloadPdfBtn');
const gstInput = document.getElementById('gstRate');

// Preview Elements
const pCompany = document.getElementById('previewCompany');
const pCompanyAddress = document.getElementById('previewCompanyAddress');
const pLogoContainer = document.getElementById('previewLogoContainer');
const pClient = document.getElementById('previewClient');
const pClientAddress = document.getElementById('previewClientAddress');
const pInvoiceNum = document.getElementById('previewInvoiceNum');
const pDate = document.getElementById('previewDate');
const pDueDate = document.getElementById('previewDueDate');
const pItemsBody = document.getElementById('previewItemsBody');
const pSubtotal = document.getElementById('previewSubtotal');
const pTax = document.getElementById('previewTax');
const pTaxRate = document.getElementById('previewTaxRate');
const pTotal = document.getElementById('previewTotal');
const pNotes = document.getElementById('previewNotes');
const pCurrency = document.getElementById('currency');

// Helpers
const formatMoney = (amount) => {
    const symbol = pCurrency.value;
    // Formatting for Indian Rupee if selected
    if (symbol === '₹') {
        return `${symbol}${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return `${symbol}${amount.toFixed(2)}`;
};

const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
};

// Auto-increment Logic
const getNextInvoiceNumber = () => {
    const saved = localStorage.getItem('lastInvoiceNumber');
    if (saved) {
        // saved is like 'INV-001'
        const parts = saved.split('-');
        if (parts.length === 2) {
            const num = parseInt(parts[1], 10) + 1;
            return `INV-${String(num).padStart(3, '0')}`;
        }
    }
    return 'INV-001';
};

// Initialize
document.getElementById('invoiceDate').value = getTodayDate();
document.getElementById('dueDate').value = getTodayDate();
document.getElementById('invoiceNumber').value = getNextInvoiceNumber();

// Set default currency to Rupee
// We need to wait for DOM to be fully loaded or just set it if script is at end
pCurrency.value = '₹';

// Render Functions
function renderItemsForm() {
    itemsContainer.innerHTML = '';
    items.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'item-row';
        row.innerHTML = `
            <input type="text" placeholder="Description" value="${item.description}" 
                   oninput="updateItem(${index}, 'description', this.value)">
            <input type="number" placeholder="Qty" value="${item.qty === 0 ? '' : item.qty}" min="0" 
                   oninput="updateItem(${index}, 'qty', this.value)">
            <input type="number" placeholder="Price" value="${item.price === 0 ? '' : item.price}" step="0.01" 
                   oninput="updateItem(${index}, 'price', this.value)">
            <input type="text" value="${formatMoney(item.qty * item.price)}" disabled 
                   class="item-total-display" id="item-total-${index}">
            <button type="button" class="btn btn-danger" onclick="removeItem(${index})">&times;</button>
        `;
        itemsContainer.appendChild(row);
    });
}

function updateItem(index, field, value) {
    let val = value;
    if (field === 'qty' || field === 'price') {
        // Allow empty string to be 0 for calculation, but keep string in UI if needed? 
        // Actually we store number in model.
        val = parseFloat(value);
        if (isNaN(val)) val = 0;
    }
    items[index][field] = val;

    // Update the row total only
    const totalField = document.getElementById(`item-total-${index}`);
    if (totalField) {
        // Use formatMoney for the disabled input too so it looks nice
        totalField.value = formatMoney(items[index].qty * items[index].price);
    }

    updatePreview();
}

// Global functions for inline event handlers
window.updateItem = updateItem;
window.removeItem = (index) => {
    items.splice(index, 1);
    renderItemsForm();
    updatePreview();
};

function updatePreview() {
    // Basic Info
    const companyName = document.getElementById('companyName').value;
    const companyOwner = document.getElementById('companyOwner').value;
    pCompany.innerHTML = `<strong>${companyName}</strong><br>${companyOwner}`;

    pCompanyAddress.innerText = document.getElementById('companyAddress').value;

    // Logo
    const logoUrl = document.getElementById('logoUrl').value;
    if (logoUrl) {
        pLogoContainer.innerHTML = `<img src="${logoUrl}" class="invoice-logo" alt="Logo">`;
    } else {
        pLogoContainer.innerHTML = '';
    }

    // Client
    const clientCompany = document.getElementById('clientCompany').value;
    const clientName = document.getElementById('clientName').value;
    pClient.innerHTML = `<strong>${clientCompany}</strong><br>${clientName}`;
    pClientAddress.innerText = document.getElementById('clientAddress').value;

    // Meta
    pInvoiceNum.innerText = document.getElementById('invoiceNumber').value;
    pDate.innerText = document.getElementById('invoiceDate').value;
    pDueDate.innerText = document.getElementById('dueDate').value;

    // Items Logic
    let subtotal = 0;
    pItemsBody.innerHTML = '';

    items.forEach(item => {
        const lineTotal = item.qty * item.price;
        subtotal += lineTotal;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.description}</td>
            <td class="text-right">${item.qty}</td>
            <td class="text-right">${formatMoney(item.price)}</td>
            <td class="text-right">${formatMoney(lineTotal)}</td>
        `;
        pItemsBody.appendChild(row);
    });

    // Totals
    const gstRateVal = parseFloat(gstInput.value) || 0;
    const tax = subtotal * (gstRateVal / 100);
    const total = subtotal + tax;

    pSubtotal.innerText = formatMoney(subtotal);
    pTax.innerText = formatMoney(tax);
    pTaxRate.innerText = gstRateVal; // Update the label percentage
    pTotal.innerText = formatMoney(total);

    // Bank Details Logic
    const bankName = document.getElementById('bankName').value;
    const accountName = document.getElementById('accountName').value;
    const accountNumber = document.getElementById('accountNumber').value;
    const ifscCode = document.getElementById('ifscCode').value;
    const pBankDetails = document.getElementById('previewBankDetails');

    if (bankName || accountName || accountNumber || ifscCode) {
        pBankDetails.style.display = 'block';
        pBankDetails.innerHTML = `
            <h4>Bank Details</h4>
            <div style="display: grid; grid-template-columns: auto 1fr; gap: 0.5rem 1rem; margin-top: 0.5rem; font-size: 0.9rem;">
                ${bankName ? `<span style="color: #64748b;">Bank:</span> <strong>${bankName}</strong>` : ''}
                ${accountName ? `<span style="color: #64748b;">Holder:</span> <strong>${accountName}</strong>` : ''}
                ${accountNumber ? `<span style="color: #64748b;">Acc No:</span> <strong>${accountNumber}</strong>` : ''}
                ${ifscCode ? `<span style="color: #64748b;">IFSC:</span> <strong>${ifscCode}</strong>` : ''}
            </div>
        `;
    } else {
        pBankDetails.style.display = 'none';
    }

    // Notes
    pNotes.innerText = document.getElementById('notes').value;
}

// Event Listeners
addItemBtn.addEventListener('click', () => {
    // Start with empty values for easier typing
    items.push({ description: '', qty: 0, price: 0 });
    renderItemsForm();
    updatePreview();
});

// Listen for any input change in the form to update preview
form.addEventListener('input', updatePreview);

// Download PDF
downloadPdfBtn.addEventListener('click', () => {
    // Save current invoice number for next time
    const currentInv = document.getElementById('invoiceNumber').value;
    localStorage.setItem('lastInvoiceNumber', currentInv);

    // Generate PDF
    const element = document.getElementById('invoicePreview');
    const opt = {
        margin: 0,
        filename: `invoice-${currentInv}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // Use html2pdf lib
    html2pdf().set(opt).from(element).save();
});

// Initial render
renderItemsForm();
updatePreview();
