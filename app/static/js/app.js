document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements - Single Prediction
    const singleForm = document.getElementById('single-predict-form');
    const invoiceInput = document.getElementById('invoice-text');
    const btnPredict = document.getElementById('btn-predict');
    const resultDisplay = document.getElementById('result-display');
    const resultCategory = document.getElementById('result-category');
    const categoryBadge = document.getElementById('category-badge');
    const resultConfidence = document.getElementById('result-confidence');
    const progressCircle = document.querySelector('.progress-ring__circle');
    
    // DOM Elements - Batch Prediction
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('csv-file-input');
    const fileInfoContainer = document.getElementById('file-info-container');
    const selectedFileName = document.getElementById('selected-file-name');
    const selectedFileSize = document.getElementById('selected-file-size');
    const btnClearFile = document.getElementById('btn-clear-file');
    const batchActionsContainer = document.getElementById('batch-actions-container');
    const btnProcessBatch = document.getElementById('btn-process-batch');
    const uploadPrompt = document.querySelector('.upload-prompt');
    
    // DOM Elements - Analytics
    const batchChartContainer = document.getElementById('batch-chart-container');
    const statTotalRows = document.getElementById('stat-total-rows');
    const statAvgConfidence = document.getElementById('stat-avg-confidence');
    
    let chartInstance = null;
    let selectedFile = null;

    // --- Circular Progress Gauge Calculations ---
    const radius = progressCircle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;
    
    progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    progressCircle.style.strokeDashoffset = circumference;

    function setConfidenceGauge(percent) {
        const offset = circumference - (percent / 100) * circumference;
        progressCircle.style.strokeDashoffset = offset;
        resultConfidence.textContent = `${Math.round(percent)}%`;
        
        // Dynamic coloring of the gauge based on confidence level
        if (percent >= 80) {
            progressCircle.style.stroke = '#34d399'; // Emerald green
        } else if (percent >= 50) {
            progressCircle.style.stroke = '#fbbf24'; // Amber yellow
        } else {
            progressCircle.style.stroke = '#f87171'; // Red
        }
    }

    // --- Single Prediction Handler ---
    singleForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const text = invoiceInput.value.trim();
        if (!text) return;

        // Visual loading state
        const btnText = btnPredict.querySelector('.btn-text');
        const spinner = btnPredict.querySelector('.spinner');
        const icon = btnPredict.querySelector('i');
        
        btnText.textContent = "Classifying...";
        spinner.classList.remove('hidden');
        icon.classList.add('hidden');
        btnPredict.disabled = true;
        resultDisplay.classList.add('hidden');

        try {
            const response = await fetch('/predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ text: text })
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || "Prediction failed");
            }

            const data = await response.json();
            
            // Render Result
            resultCategory.textContent = data.category;
            
            // Setup badge styles
            categoryBadge.className = 'badge'; // Reset classes
            const lowerCat = data.category.toLowerCase().replace('/', '');
            
            if (lowerCat.includes('logistics')) categoryBadge.classList.add('logistics');
            else if (lowerCat.includes('supplies') || lowerCat.includes('office')) categoryBadge.classList.add('supplies');
            else if (lowerCat.includes('cloud') || lowerCat.includes('software')) categoryBadge.classList.add('software');
            else if (lowerCat.includes('utilities')) categoryBadge.classList.add('utilities');
            else if (lowerCat.includes('travel')) categoryBadge.classList.add('travel');
            else if (lowerCat.includes('inventory')) categoryBadge.classList.add('inventory');
            
            categoryBadge.textContent = data.category;
            
            // Set Gauge
            setConfidenceGauge(data.confidence * 100);
            
            resultDisplay.classList.remove('hidden');
        } catch (error) {
            alert(`Error: ${error.message}`);
        } finally {
            btnText.textContent = "Classify Expense";
            spinner.classList.add('hidden');
            icon.classList.remove('hidden');
            btnPredict.disabled = false;
        }
    });

    // --- Interactive Playground Presets ---
    const presetButtons = document.querySelectorAll('.preset-btn');
    presetButtons.forEach(button => {
        button.addEventListener('click', () => {
            const text = button.getAttribute('data-text');
            invoiceInput.value = text;
            
            // Scroll to single predict form
            singleForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            // Automatically submit
            singleForm.dispatchEvent(new Event('submit'));
        });
    });

    // --- Drag and Drop / File Selection Handlers ---
    
    // Clicking the drop zone triggers file input
    dropZone.addEventListener('click', (e) => {
        // Prevent click bubbling up from elements inside if necessary, 
        // but since input is inside we just click it programmatically
        if (e.target !== fileInput && e.target !== btnClearFile && !btnClearFile.contains(e.target)) {
            fileInput.click();
        }
    });

    // Drag-over styling
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.remove('dragover');
        }, false);
    });

    // Handling drop
    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files.length > 0) {
            handleFileSelection(files[0]);
        }
    });

    // Handling file browser selection
    fileInput.addEventListener('change', (e) => {
        if (fileInput.files.length > 0) {
            handleFileSelection(fileInput.files[0]);
        }
    });

    function handleFileSelection(file) {
        if (!file.name.endsWith('.csv')) {
            alert("Only CSV files are supported.");
            return;
        }
        
        selectedFile = file;
        selectedFileName.textContent = file.name;
        
        // Convert file size to readable format
        const sizeKb = (file.size / 1024).toFixed(1);
        selectedFileSize.textContent = `${sizeKb} KB`;
        
        // Show file metadata, hide upload prompt
        uploadPrompt.classList.add('hidden');
        fileInfoContainer.classList.remove('hidden');
        batchActionsContainer.classList.remove('hidden');
    }

    // Resetting file selection
    btnClearFile.addEventListener('click', (e) => {
        e.stopPropagation(); // Avoid triggering dropZone click
        resetFileUpload();
    });

    function resetFileUpload() {
        selectedFile = null;
        fileInput.value = '';
        fileInfoContainer.classList.add('hidden');
        batchActionsContainer.classList.add('hidden');
        uploadPrompt.classList.remove('hidden');
        batchChartContainer.classList.add('hidden');
    }

    // --- Batch Processing Trigger ---
    btnProcessBatch.addEventListener('click', async () => {
        if (!selectedFile) return;

        const btnText = btnProcessBatch.querySelector('.btn-text');
        const spinner = btnProcessBatch.querySelector('.spinner');
        const icon = btnProcessBatch.querySelector('i');

        btnText.textContent = "Processing CSV...";
        spinner.classList.remove('hidden');
        icon.classList.add('hidden');
        btnProcessBatch.disabled = true;

        const formData = new FormData();
        formData.append('file', selectedFile);

        try {
            const response = await fetch('/predict/csv', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(errText || "Batch processing failed.");
            }

            const responseBlob = await response.blob();
            const responseText = await responseBlob.text();
            
            // Process CSV locally in JS to render analytics
            parseAndRenderBatchAnalytics(responseText);
            
            // Create download link and trigger download
            const url = window.URL.createObjectURL(responseBlob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `classified_${selectedFile.name}`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            
        } catch (error) {
            alert(`Error: ${error.message}`);
        } finally {
            btnText.textContent = "Process and Download CSV";
            spinner.classList.add('hidden');
            icon.classList.remove('hidden');
            btnProcessBatch.disabled = false;
        }
    });

    // --- Local CSV Parsing & Chart.js Rendering ---
    function parseAndRenderBatchAnalytics(csvText) {
        // Simple CSV parser
        const lines = csvText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
        if (lines.length < 2) return;

        const headers = lines[0].split(',');
        const catIdx = headers.indexOf('predicted_category');
        const confIdx = headers.indexOf('confidence_score');

        if (catIdx === -1 || confIdx === -1) return;

        const categoryCounts = {};
        let totalConfidence = 0;
        let validRows = 0;

        for (let i = 1; i < lines.length; i++) {
            // Regex to handle potential commas in quoted text values
            const matches = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(',');
            const category = matches[catIdx]?.replace(/^"|"$/g, '').trim();
            const confidence = parseFloat(matches[confIdx]?.replace(/^"|"$/g, '').trim());

            if (category) {
                categoryCounts[category] = (categoryCounts[category] || 0) + 1;
                if (!isNaN(confidence)) {
                    totalConfidence += confidence;
                }
                validRows++;
            }
        }

        const avgConf = (totalConfidence / validRows) * 100;

        // Render Stats
        statTotalRows.textContent = validRows;
        statAvgConfidence.textContent = `${Math.round(avgConf)}%`;

        // Render Chart.js
        renderChart(categoryCounts);
        
        // Show analytics container
        batchChartContainer.classList.remove('hidden');
        batchChartContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function renderChart(categoryCounts) {
        const ctx = document.getElementById('categoryChart').getContext('2d');
        
        if (chartInstance) {
            chartInstance.destroy();
        }

        const labels = Object.keys(categoryCounts);
        const data = Object.values(categoryCounts);
        
        // Get theme HSL colors mapped to standard Chart.js rgba values
        const colors = labels.map(label => {
            const cat = label.toLowerCase();
            if (cat.includes('logistics')) return 'rgba(192, 132, 252, 0.7)'; // Logistics
            if (cat.includes('supplies') || cat.includes('office')) return 'rgba(52, 211, 153, 0.7)'; // Supplies
            if (cat.includes('cloud') || cat.includes('software')) return 'rgba(96, 165, 250, 0.7)'; // Software
            if (cat.includes('utilities')) return 'rgba(251, 191, 36, 0.7)'; // Utilities
            if (cat.includes('travel')) return 'rgba(244, 114, 182, 0.7)'; // Travel
            if (cat.includes('inventory')) return 'rgba(45, 212, 191, 0.7)'; // Inventory
            return 'rgba(139, 92, 246, 0.7)'; // Fallback primary purple
        });

        chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Invoices Classified',
                    data: data,
                    backgroundColor: colors,
                    borderColor: colors.map(c => c.replace('0.7', '1')),
                    borderWidth: 1.5,
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        titleFont: { family: 'Outfit', size: 13, weight: 'bold' },
                        bodyFont: { family: 'Outfit', size: 12 },
                        borderColor: 'rgba(255, 255, 255, 0.08)',
                        borderWidth: 1
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(255, 255, 255, 0.04)'
                        },
                        ticks: {
                            color: '#9ca3af',
                            font: { family: 'Outfit', size: 11 },
                            stepSize: 1
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#9ca3af',
                            font: { family: 'Outfit', size: 11 }
                        }
                    }
                }
            }
        });
    }
});
