// Global state
    const state = {
        sessionId: 'session_' + Math.random().toString(36).substring(2, 15),
        lastPrediction: null,
        apiBaseUrl: '', // Empty for relative URLs, set to full URL if needed
        spotsExpanded: false,
        chatOpen: false
    };

    // DOM elements
    const elements = {
        fileUpload: document.getElementById('file-upload'),
        fileName: document.getElementById('file-name'),
        uploadButton: document.getElementById('upload-button'),
        uploadStatus: document.getElementById('upload-status'),
        resultsSection: document.getElementById('results-section'),
        resultsContainer: document.getElementById('results-container'),
        noResultsMessage: document.getElementById('no-results-message'),
        predictionBadge: document.getElementById('prediction-badge'),
        positiveCount: document.getElementById('positive-count'),
        totalSpots: document.getElementById('total-spots'),
        positivePercentage: document.getElementById('positive-percentage'),
        thresholdApplied: document.getElementById('threshold-applied'),
        highConfidenceCount: document.getElementById('high-confidence-count'),
        analysisDate: document.getElementById('analysis-date'),
        confidenceBar: document.getElementById('confidence-bar'),
        confidenceBarContainer: document.getElementById('confidence-bar-container'),
        interpretationText: document.getElementById('interpretation-text'),
        spotsHeader: document.getElementById('spots-header'),
        spotsToggle: document.getElementById('spots-toggle'),
        spotsList: document.getElementById('spots-list'),
        chatToggleButton: document.getElementById('chat-toggle-button'),
        chatDrawer: document.getElementById('chat-drawer'),
        chatClose: document.getElementById('chat-close'),
        chatOverlay: document.getElementById('chat-overlay'),
        chatContainer: document.getElementById('chat-container'),
        messageInput: document.getElementById('message-input'),
        sendButton: document.getElementById('send-button')
    };

    // Add event listeners
    elements.fileUpload.addEventListener('change', handleFileSelect);
    elements.uploadButton.addEventListener('click', handleUpload);
    elements.sendButton.addEventListener('click', handleSendMessage);
    elements.messageInput.addEventListener('keypress', event => {
        if (event.key === 'Enter') handleSendMessage();
    });
    elements.spotsHeader.addEventListener('click', toggleSpotsList);
    elements.chatToggleButton.addEventListener('click', toggleChat);
    elements.chatClose.addEventListener('click', toggleChat);
    elements.chatOverlay.addEventListener('click', toggleChat);

    // Initialize application
    function init() {
        // Add a welcome message to the chat
        addMessage('Welcome to the Cancer Prediction Assistant. Please upload a CSV file with gene expression data to get started.', 'system');
    }

    // Scroll to results section
    function scrollToResults() {
        elements.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Toggle chat drawer
    function toggleChat() {
        state.chatOpen = !state.chatOpen;
        
        if (state.chatOpen) {
            elements.chatDrawer.classList.add('open');
            elements.chatOverlay.classList.add('visible');
            elements.chatToggleButton.classList.remove('pulse');
            setTimeout(() => {
                elements.messageInput.focus();
            }, 300);
        } else {
            elements.chatDrawer.classList.remove('open');
            elements.chatOverlay.classList.remove('visible');
        }
    }

    // Toggle spots list expansion
    function toggleSpotsList() {
        state.spotsExpanded = !state.spotsExpanded;
        
        if (state.spotsExpanded) {
            elements.spotsList.classList.add('expanded');
            elements.spotsToggle.classList.add('expanded');
            elements.spotsToggle.textContent = '▲';
        } else {
            elements.spotsList.classList.remove('expanded');
            elements.spotsToggle.classList.remove('expanded');
            elements.spotsToggle.textContent = '▼';
        }
    }

    // Handle file selection
    function handleFileSelect(event) {
        const file = event.target.files[0];
        if (file) {
            elements.fileName.textContent = file.name;
        } else {
            elements.fileName.textContent = '';
        }
    }

    // Handle file upload
    async function handleUpload() {
        const file = elements.fileUpload.files[0];
        if (!file) {
            showUploadStatus('Please select a CSV file first', 'error');
            return;
        }

        if (!file.name.endsWith('.csv')) {
            showUploadStatus('Only CSV files are accepted', 'error');
            return;
        }

        showUploadStatus('Uploading and analyzing...', 'info');
        
        const formData = new FormData();
        formData.append('file', file);
        formData.append('session_id', state.sessionId);

        try {
            const response = await fetch(`${state.apiBaseUrl}/upload-gene-data/`, {
                method: 'POST',
                body: formData
            });

            const data = await response.json();
            
            if (data.status === 'success') {
                // Add a success message with the file name
                showUploadStatus(`Successfully read file: ${file.name}`, 'success');
                
                // Wait a moment before showing analysis results
                setTimeout(() => {
                    state.lastPrediction = data.prediction;
                    displayResults(data);
                    
                    // Scroll to results section
                    scrollToResults();
                    
                    // Add messages to chat
                    addMessage(`[Uploaded ${file.name}]`, 'user');
                    addMessage(data.response, 'system');
                    
                    // Show chat button pulse animation to encourage interaction
                    if (!state.chatOpen) {
                        elements.chatToggleButton.classList.add('pulse');
                    }
                }, 1000);
            } else {
                showUploadStatus(`Error: ${data.message}`, 'error');
            }
        } catch (error) {
            showUploadStatus(`Error: ${error.message}`, 'error');
        }
    }

    // Handle sending a message
    async function handleSendMessage() {
        const message = elements.messageInput.value.trim();
        if (!message) return;

        addMessage(message, 'user');
        elements.messageInput.value = '';

        const formData = new FormData();
        formData.append('message', message);
        formData.append('session_id', state.sessionId);

        try {
            const response = await fetch(`${state.apiBaseUrl}/chat/`, {
                method: 'POST',
                body: formData
            });

            const data = await response.json();
            addMessage(data.response, 'system');
        } catch (error) {
            addMessage(`Error: ${error.message}`, 'system');
        }
    }

    // Display the prediction results
    function displayResults(data) {
        const prediction = data.prediction;

        // Show results container and properly hide "no results" message
        elements.resultsContainer.style.display = 'block';
        elements.resultsContainer.classList.remove('hidden');
        
        // Completely hide the no results message
        elements.noResultsMessage.style.display = 'none';
        elements.noResultsMessage.classList.add('hidden');
        elements.noResultsMessage.setAttribute('aria-hidden', 'true');
        
        // Update the summary data from the prediction object
        if (prediction.summary) {
            elements.positiveCount.textContent = prediction.summary.positive_count;
            elements.totalSpots.textContent = prediction.summary.total_spots;
            elements.positivePercentage.textContent = prediction.summary.positive_percentage + '%';
            elements.thresholdApplied.textContent = prediction.summary.threshold_applied;
            elements.highConfidenceCount.textContent = prediction.summary.high_confidence_count;
            
            // Set badge based on positive percentage
            const percentage = prediction.summary.positive_percentage;
            if (percentage > 60) {
                elements.predictionBadge.textContent = 'High Risk';
                elements.predictionBadge.className = 'badge high-risk';
            } else if (percentage > 30) {
                elements.predictionBadge.textContent = 'Medium Risk';
                elements.predictionBadge.className = 'badge medium-risk';
            } else {
                elements.predictionBadge.textContent = 'Low Risk';
                elements.predictionBadge.className = 'badge low-risk';
            }
            
            // Set confidence bar based on positive percentage
            elements.confidenceBar.style.width = `${percentage}%`;
            
            // Set confidence bar color
            elements.confidenceBarContainer.className = 'confidence-bar-container';
            if (percentage > 60) {
                elements.confidenceBarContainer.classList.add('high-risk');
            } else if (percentage > 30) {
                elements.confidenceBarContainer.classList.add('medium-risk');
            } else {
                elements.confidenceBarContainer.classList.add('low-risk');
            }
        }
        
        // Set the current date
        elements.analysisDate.textContent = new Date().toLocaleString();
        
        // Display individual spot predictions if available
        elements.spotsList.innerHTML = ''; // Clear existing content
        
        if (prediction.spot_predictions && prediction.spot_predictions.length > 0) {
            prediction.spot_predictions.forEach((spot, index) => {
                const spotElement = document.createElement('div');
                spotElement.className = 'spot-item';
                const threshold = prediction.summary.threshold_applied || 0.5;
                
                // Check if 'confidence' property exists, otherwise use 'prediction' value
                const confidenceValue = spot.hasOwnProperty('confidence') 
                    ? spot.confidence 
                    : spot.prediction * 100;
                
                spotElement.innerHTML = `
                    <span class="spot-id">Spot ${index + 1}</span>
                    <span class="spot-prediction ${spot.prediction > threshold ? 'positive' : 'negative'}">
                        ${spot.prediction > threshold ? 'Positive' : 'Negative'}
                    </span>
                    <span class="spot-confidence">Confidence: ${confidenceValue.toFixed(2)}%</span>
                `;
                elements.spotsList.appendChild(spotElement);
            });
            
            // Show the count of spots in the header
            const spotCount = prediction.spot_predictions.length;
            elements.spotsHeader.querySelector('h3').textContent = `Spot Predictions (${spotCount})`;
        } else {
            elements.spotsList.innerHTML = '<p>No individual spot predictions available.</p>';
        }
        
        // Set interpretation text - use the response which contains the full text
        elements.interpretationText.textContent = data.response;
    }

    // Show upload status message
    function showUploadStatus(message, type = 'info') {
        elements.uploadStatus.textContent = message;
        elements.uploadStatus.className = `status-message status-${type}`;
    }

    // Add a message to the chat
    function addMessage(content, role) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        messageContent.textContent = content;
        
        messageDiv.appendChild(messageContent);
        elements.chatContainer.appendChild(messageDiv);
        elements.chatContainer.scrollTop = elements.chatContainer.scrollHeight;
    }

    // Initialize the app
    init();