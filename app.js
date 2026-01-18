// ============================================
// ASPECTS DEFINITION
// ============================================
const ASPECTS = [
    'Identity Rules',
    'Subject Count & Framing',
    'Pose & Body Mechanics',
    'Environment Type',
    'Environment Details',
    'Time & Atmosphere',
    'Clothing & Wearables',
    'Props & Objects',
    'Interaction Rules',
    'Lighting',
    'Color Palette',
    'Camera & Lens',
    'Style & Rendering',
    'Quality & Detail',
    'Negative Constraints'
];

// ============================================
// DATA STORAGE
// ============================================
let globalDefaults = {};
let themes = [];
let appState = {
    currentTheme: '',
    aspects: {}
};

// localStorage keys
const STORAGE_KEYS = {
    CUSTOM_THEMES: 'promptforge_custom_themes',
    CUSTOM_ATTRIBUTES: 'promptforge_custom_attributes'
};

// Default modes for each aspect
const DEFAULT_MODES = {
    'Identity Rules': 'global',
    'Subject Count & Framing': 'ai-decide',
    'Pose & Body Mechanics': 'suggest',
    'Environment Type': 'suggest',
    'Environment Details': 'suggest',
    'Time & Atmosphere': 'ai-decide',
    'Clothing & Wearables': 'suggest',
    'Props & Objects': 'suggest',
    'Interaction Rules': 'suggest',
    'Lighting': 'suggest',
    'Color Palette': 'ai-decide',
    'Camera & Lens': 'suggest',
    'Style & Rendering': 'suggest',
    'Quality & Detail': 'global',
    'Negative Constraints': 'global'
};

// Initialize aspect states
function initializeAspectStates() {
    ASPECTS.forEach(aspect => {
        const defaultMode = DEFAULT_MODES[aspect] || 'global';
        appState.aspects[aspect] = {
            mode: defaultMode,
            editedText: '', // user-edited text for global/suggest/custom
            originalGlobal: '', // original value from global.json
            originalTheme: '', // original value from theme.json (if available)
            isEditing: false // track if textarea is in edit mode
        };
    });
}

// ============================================
// LOCALSTORAGE FUNCTIONS
// ============================================
function loadCustomThemes() {
    try {
        const stored = localStorage.getItem(STORAGE_KEYS.CUSTOM_THEMES);
        return stored ? JSON.parse(stored) : [];
    } catch (error) {
        console.error('Error loading custom themes from localStorage:', error);
        return [];
    }
}

function saveCustomThemes(customThemes) {
    try {
        localStorage.setItem(STORAGE_KEYS.CUSTOM_THEMES, JSON.stringify(customThemes));
    } catch (error) {
        console.error('Error saving custom themes to localStorage:', error);
        alert('Warning: Could not save custom themes to browser storage. They may not persist across sessions.');
    }
}

function loadCustomAttributes() {
    try {
        const stored = localStorage.getItem(STORAGE_KEYS.CUSTOM_ATTRIBUTES);
        return stored ? JSON.parse(stored) : [];
    } catch (error) {
        console.error('Error loading custom attributes from localStorage:', error);
        return [];
    }
}

function saveCustomAttributes(customAttributes) {
    try {
        localStorage.setItem(STORAGE_KEYS.CUSTOM_ATTRIBUTES, JSON.stringify(customAttributes));
    } catch (error) {
        console.error('Error saving custom attributes to localStorage:', error);
        alert('Warning: Could not save custom attributes to browser storage. They may not persist across sessions.');
    }
}

function mergeCustomDataWithOriginal(originalThemes, originalGlobalDefaults) {
    // Load custom themes and attributes from localStorage
    const customThemes = loadCustomThemes();
    const customAttributes = loadCustomAttributes();
    
    // Merge themes: start with original, then add/update with custom themes
    const mergedThemes = [...originalThemes];
    const mergedGlobalDefaults = {...originalGlobalDefaults};
    
    // Merge custom themes (by name - update if exists, add if new)
    customThemes.forEach(customTheme => {
        if (!customTheme || !customTheme.name) return;
        
        const existingIndex = mergedThemes.findIndex(t => t.name === customTheme.name);
        if (existingIndex !== -1) {
            // Update existing theme
            mergedThemes[existingIndex] = customTheme;
        } else {
            // Add new custom theme
            mergedThemes.push(customTheme);
        }
    });
    
    // Merge custom attributes into global defaults
    customAttributes.forEach(attr => {
        if (attr && typeof attr === 'string' && attr.trim()) {
            // Add custom attribute to global defaults if not present
            if (!(attr in mergedGlobalDefaults)) {
                mergedGlobalDefaults[attr] = '';
            }
        }
    });
    
    // Ensure all themes have all attributes (including custom ones)
    const allAttributes = [...new Set([...Object.keys(mergedGlobalDefaults), ...ASPECTS])];
    mergedThemes.forEach(theme => {
        if (!theme.suggestions) {
            theme.suggestions = {};
        }
        // Add missing attributes with blank values
        allAttributes.forEach(attr => {
            if (!(attr in theme.suggestions)) {
                theme.suggestions[attr] = '';
            }
        });
    });
    
    return { themes: mergedThemes, globalDefaults: mergedGlobalDefaults, customAttributes };
}

// ============================================
// LOAD JSON FILES
// ============================================
async function loadData() {
    const loadingSpinner = document.getElementById('loading-spinner');
    if (loadingSpinner) {
        loadingSpinner.classList.add('active');
    }
    
    try {
        console.log('Starting to load data...');
        
        // Load global defaults
        const globalResponse = await fetch('global.json');
        if (!globalResponse.ok) {
            throw new Error(`Failed to load global.json: ${globalResponse.status} ${globalResponse.statusText}`);
        }
        const originalGlobalDefaults = await globalResponse.json();
        
        // Load themes
        const themeResponse = await fetch('theme.json');
        if (!themeResponse.ok) {
            throw new Error(`Failed to load theme.json: ${themeResponse.status} ${themeResponse.statusText}`);
        }
        const originalThemes = await themeResponse.json();
        
        console.log('Global defaults loaded:', Object.keys(originalGlobalDefaults).length, 'items');
        console.log('Themes loaded:', Array.isArray(originalThemes) ? originalThemes.length : 'not an array');
        
        // Merge with custom data from localStorage
        const merged = mergeCustomDataWithOriginal(originalThemes, originalGlobalDefaults);
        themes = merged.themes;
        globalDefaults = merged.globalDefaults;
        
        // Update ASPECTS array to include custom attributes
        const customAttrs = merged.customAttributes;
        customAttrs.forEach(attr => {
            if (attr && typeof attr === 'string' && attr.trim() && !ASPECTS.includes(attr)) {
                ASPECTS.push(attr);
            }
        });
        
        // Initialize aspect states with loaded data
        initializeAspectStates();
        
        // Populate original values and set default edited text based on mode
        ASPECTS.forEach(aspect => {
            const aspectState = appState.aspects[aspect];
            if (globalDefaults[aspect]) {
                aspectState.originalGlobal = globalDefaults[aspect];
            }
            
            // Set initial edited text based on default mode
            if (aspectState.mode === 'global' && aspectState.originalGlobal) {
                aspectState.editedText = aspectState.originalGlobal;
            } else if (aspectState.mode === 'suggest') {
                // Will be populated when theme is selected or in handleModeChange
                // For now, keep editedText empty - it will show as preview
                aspectState.editedText = '';
            } else {
                aspectState.editedText = '';
            }
        });
        
        loadingSpinner.classList.remove('active');
        console.log('Data loaded successfully, initializing app...');
        initializeApp();
    } catch (error) {
        console.error('Error loading data:', error);
        console.error('Error stack:', error.stack);
        
        // Show error prominently
        const container = document.getElementById('aspects-container');
        if (container) {
            container.innerHTML = `
                <div class="alert alert-danger" role="alert">
                    <h5><i class="bi bi-exclamation-triangle"></i> Error Loading Configuration Files</h5>
                    <p><strong>Error:</strong> ${error.message}</p>
                    <p>Make sure <code>global.json</code> and <code>theme.json</code> are in the same directory as <code>index.html</code></p>
                    <p>Check the browser console (F12) for more details.</p>
                </div>
            `;
        }
        
        if (loadingSpinner) {
            loadingSpinner.classList.remove('active');
            loadingSpinner.innerHTML = `
                <div class="alert alert-danger" role="alert">
                    <i class="bi bi-exclamation-triangle"></i> Error loading configuration files: ${error.message}
                    <br>Make sure global.json and theme.json are in the same directory as index.html
                </div>
            `;
        }
        
        // Try to initialize with empty data so at least the UI structure is visible
        try {
            themes = [];
            globalDefaults = {};
            initializeAspectStates();
            initializeApp();
        } catch (initError) {
            console.error('Failed to initialize app even with empty data:', initError);
        }
    }
}

// ============================================
// UI GENERATION
// ============================================
function initializeApp() {
    console.log('Initializing app...');
    console.log('Themes:', themes.length);
    console.log('Global defaults:', Object.keys(globalDefaults).length);
    console.log('Aspects:', ASPECTS.length);
    
    const container = document.getElementById('aspects-container');
    if (!container) {
        console.error('aspects-container not found!');
        return;
    }
    
    // First, populate dropdown WITHOUT calling updateThemeSuggestions
    populateThemeDropdown(false);
    
    // Build cards BEFORE updating theme suggestions
    buildAspectCards();
    
    // Attach event listeners
    attachEventListeners();
    
    // Now update theme suggestions AFTER cards are built
    if (themes.length > 0 && appState.currentTheme) {
        updateThemeSuggestions();
    }
    
    // Automatically select a random theme on page load (this will call updateThemeSuggestions)
    if (themes.length > 0) {
        pickRandomTheme();
    }
    
    console.log('App initialized successfully');
}

function populateThemeDropdown(updateSuggestions = true) {
    const themeSelect = document.getElementById('theme-select');
    if (!themeSelect) {
        console.error('theme-select not found!');
        return;
    }
    
    themeSelect.innerHTML = ''; // Remove "None" option
    
    themes.forEach(theme => {
        const option = document.createElement('option');
        option.value = theme.name;
        option.textContent = theme.name;
        themeSelect.appendChild(option);
    });
    
    // Auto-select first theme if available and none selected
    if (themes.length > 0 && !appState.currentTheme) {
        const firstTheme = themes[0];
        themeSelect.value = firstTheme.name;
        appState.currentTheme = firstTheme.name;
        // Only update suggestions if cards have been built AND updateSuggestions is true
        if (updateSuggestions) {
            // Double-check that cards exist before calling
            const container = document.getElementById('aspects-container');
            if (container && container.children.length > 0) {
                updateThemeSuggestions();
            }
        }
    }
}

function buildAspectCards() {
    const container = document.getElementById('aspects-container');
    if (!container) {
        console.error('aspects-container not found in buildAspectCards!');
        return;
    }
    
    console.log('Building aspect cards for', ASPECTS.length, 'aspects');
    container.innerHTML = '';
    
    ASPECTS.forEach(aspect => {
        try {
            const card = createAspectCard(aspect);
            container.appendChild(card);
        } catch (error) {
            console.error('Error creating card for', aspect, error);
        }
    });
    
    console.log('Aspect cards built, container children:', container.children.length);
}

function createAspectCard(aspectName) {
    const aspectState = appState.aspects[aspectName];
    const hasGlobal = globalDefaults.hasOwnProperty(aspectName);
    const globalDisabled = !hasGlobal ? 'disabled' : '';
    const globalChecked = aspectState.mode === 'global' ? 'checked' : '';
    const aiChecked = aspectState.mode === 'ai-decide' ? 'checked' : '';
    const suggestChecked = aspectState.mode === 'suggest' ? 'checked' : '';
    const customChecked = aspectState.mode === 'custom' ? 'checked' : '';
    
    // Determine which textarea should be active
    const showTextarea = ['global', 'suggest', 'custom'].includes(aspectState.mode);
    const isReadOnly = aspectState.mode === 'suggest' && !aspectState.isEditing;
    const textareaValue = aspectState.editedText || '';
    
    // Get original values for reset
    const originalGlobal = aspectState.originalGlobal || '';
    const originalTheme = aspectState.originalTheme || '';
    
    const cardId = aspectName.replace(/\s+/g, '-').toLowerCase();
    
    // Determine preview text (read-only) vs editable text
    let previewText = '';
    if (aspectState.mode === 'suggest' && !aspectState.isEditing) {
        previewText = getThemeSuggestion(aspectName) || aspectState.originalGlobal || '';
    }
    
    const card = document.createElement('div');
    card.className = 'aspect-card';
    card.id = `aspect-${cardId}`;
    card.innerHTML = `
        <div class="row g-3">
            <!-- LEFT COLUMN: Name + Radio buttons -->
            <div class="col-md-4 aspect-left-col">
                <div class="aspect-title">${aspectName}</div>
                
                <div class="form-check">
                    <input class="form-check-input" type="radio" name="${cardId}-mode" id="${cardId}-global" value="global" ${globalDisabled} ${globalChecked}>
                    <label class="form-check-label" for="${cardId}-global">
                        Refer Global${!hasGlobal ? ' (not available)' : ''}
                    </label>
                </div>
                
                <div class="form-check">
                    <input class="form-check-input" type="radio" name="${cardId}-mode" id="${cardId}-ai-decide" value="ai-decide" ${aiChecked}>
                    <label class="form-check-label" for="${cardId}-ai-decide">
                        Let AI Decide
                    </label>
                </div>
                
                <div class="form-check">
                    <input class="form-check-input" type="radio" name="${cardId}-mode" id="${cardId}-suggest" value="suggest" ${suggestChecked}>
                    <label class="form-check-label" for="${cardId}-suggest">
                        Suggest (Theme-based)
                    </label>
                </div>
                
                <div class="form-check">
                    <input class="form-check-input" type="radio" name="${cardId}-mode" id="${cardId}-custom" value="custom" ${customChecked}>
                    <label class="form-check-label" for="${cardId}-custom">
                        Custom
                    </label>
                </div>
            </div>
            
            <!-- RIGHT COLUMN: Textarea + Buttons -->
            <div class="col-md-8 aspect-right-col">
                <div class="editable-textarea ${showTextarea ? 'active' : ''}">
                    ${aspectState.mode === 'suggest' && !aspectState.isEditing ? `
                        <!-- Read-only preview for Suggest mode -->
                        <label class="form-label fw-bold">Preview (Theme Suggestion):</label>
                        <textarea 
                            id="${cardId}-preview" 
                            class="form-control" 
                            rows="3"
                            readonly
                            style="background-color: #f8f9fa;"
                        >${previewText}</textarea>
                    ` : showTextarea ? `
                        <!-- Editable textarea -->
                        <label for="${cardId}-textarea" class="form-label fw-bold">
                            ${aspectState.mode === 'global' ? 'Global Default:' : 
                              aspectState.mode === 'suggest' ? 'Theme Suggestion:' : 
                              'Custom Text:'}
                        </label>
                        <textarea 
                            id="${cardId}-textarea" 
                            class="form-control" 
                            rows="3"
                            ${!showTextarea ? 'disabled' : ''}
                            data-original-global="${originalGlobal}"
                            data-original-theme="${originalTheme}"
                        >${textareaValue}</textarea>
                    ` : ''}
                    
                    <div class="mt-2 aspect-buttons">
                        ${aspectState.mode === 'suggest' && !aspectState.isEditing ? `
                            <button class="btn btn-sm btn-primary edit-aspect-btn" data-aspect="${aspectName}">
                                <i class="bi bi-pencil"></i> Edit
                            </button>
                        ` : showTextarea ? `
                            <button class="btn btn-sm btn-secondary reset-to-global-btn" data-aspect="${aspectName}" ${!hasGlobal || aspectState.mode === 'custom' ? 'style="display:none;"' : ''}>
                                <i class="bi bi-arrow-counterclockwise"></i> Reset to Global
                            </button>
                            ${aspectState.mode === 'suggest' ? `
                                <button class="btn btn-sm btn-secondary reset-to-suggest-btn" data-aspect="${aspectName}">
                                    <i class="bi bi-arrow-counterclockwise"></i> Reset to Suggest
                                </button>
                            ` : ''}
                        ` : ''}
                    </div>
                </div>
            </div>
        </div>
    `;
    
    return card;
}

function attachEventListeners() {
    // Theme selector
    const themeSelect = document.getElementById('theme-select');
    if (themeSelect) {
        themeSelect.addEventListener('change', (e) => {
            // Ensure a theme is always selected
            if (!e.target.value && themes.length > 0) {
                e.target.value = themes[0].name;
            }
            appState.currentTheme = e.target.value;
            updateThemeSuggestions();
        });
    }
    
    // Random theme button
    const randomBtn = document.getElementById('random-theme-btn');
    if (randomBtn) {
        randomBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            pickRandomTheme();
        });
    }
    
    // Jump to prompt button
    const jumpBtn = document.getElementById('jump-to-prompt-btn');
    if (jumpBtn) {
        jumpBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            jumpToPrompt();
        });
    }
    
    // Random prompt button
    const randomPromptBtn = document.getElementById('random-prompt-btn');
    if (randomPromptBtn) {
        randomPromptBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            generateRandomPrompt();
        });
    }
    
    // Settings link
    const settingsLink = document.getElementById('settings-link');
    if (settingsLink) {
        settingsLink.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            showSettingsPage();
        });
    }
    
    // Home link
    const homeLink = document.getElementById('home-link');
    if (homeLink) {
        homeLink.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            showMainPage();
        });
    }
    
    // Attach listeners for all aspects
    ASPECTS.forEach(aspect => {
        attachAspectListeners(aspect);
    });
    
    // Generate button
    const generateBtn = document.getElementById('generate-btn');
    if (generateBtn) {
        generateBtn.addEventListener('click', function(e) {
            e.preventDefault();
            generatePrompt();
        });
    }
    
    // Copy button
    const copyBtn = document.getElementById('copy-btn');
    if (copyBtn) {
        copyBtn.addEventListener('click', function(e) {
            e.preventDefault();
            copyToClipboard();
        });
    }
    
    
    // Use event delegation for buttons that might be recreated
    const mainContainer = document.getElementById('main');
    if (mainContainer) {
        mainContainer.addEventListener('click', function(e) {
            const target = e.target;
            const button = target.closest('button') || target.closest('a');
            
            if (button) {
                const id = button.id;
                if (id === 'random-theme-btn') {
                    e.preventDefault();
                    e.stopPropagation();
                    pickRandomTheme();
                } else if (id === 'jump-to-prompt-btn') {
                    e.preventDefault();
                    e.stopPropagation();
                    jumpToPrompt();
                } else if (id === 'generate-btn') {
                    e.preventDefault();
                    e.stopPropagation();
                    generatePrompt();
                } else if (id === 'copy-btn') {
                    e.preventDefault();
                    e.stopPropagation();
                    copyToClipboard();
                }
            }
        });
    }
    
    // Event delegation for header links
    const headerSection = document.querySelector('.header-section');
    if (headerSection) {
        headerSection.addEventListener('click', function(e) {
            const target = e.target;
            const link = target.closest('a') || target;
            
            if (link.id === 'random-prompt-btn') {
                e.preventDefault();
                e.stopPropagation();
                generateRandomPrompt();
            } else if (link.id === 'settings-link') {
                e.preventDefault();
                e.stopPropagation();
                showSettingsPage();
            } else if (link.id === 'home-link') {
                e.preventDefault();
                e.stopPropagation();
                showMainPage();
            }
        });
    }
}

function generateRandomPrompt() {
    // Experimental: Generate a random prompt by randomly selecting from themes
    // For attributes with global preselected, use global default
    // For attributes with theme-specific, randomly pick from available themes (each from different theme)
    
    if (themes.length === 0) {
        alert('No themes available! Please add themes in Settings first.');
        return;
    }
    
    // Reset all aspect modes first
    ASPECTS.forEach(aspect => {
        const defaultMode = DEFAULT_MODES[aspect] || 'global';
        appState.aspects[aspect].mode = defaultMode;
    });
    
    // Used themes tracker to ensure variety (each attribute from different theme)
    const usedThemes = new Set();
    
    // Process each aspect
    ASPECTS.forEach(aspect => {
        const aspectState = appState.aspects[aspect];
        const defaultMode = DEFAULT_MODES[aspect] || 'global';
        
        if (defaultMode === 'global') {
            // Use global default
            aspectState.mode = 'global';
            if (globalDefaults[aspect]) {
                aspectState.editedText = globalDefaults[aspect];
            } else {
                aspectState.editedText = '';
            }
        } else if (defaultMode === 'ai-decide') {
            // Skip AI decide mode
            aspectState.mode = 'ai-decide';
            aspectState.editedText = '';
        } else {
            // For suggest/custom mode, try to find a random theme that has this attribute
            // Try up to 4 different random themes
            let found = false;
            let attempts = 0;
            const maxAttempts = 4;
            const attemptedThemes = new Set();
            
            while (!found && attempts < maxAttempts) {
                // Get a random theme that hasn't been tried yet
                const availableThemes = themes.filter(t => 
                    !attemptedThemes.has(t.name) && 
                    t.suggestions && 
                    t.suggestions[aspect] !== undefined &&
                    t.suggestions[aspect].trim() !== ''
                );
                
                if (availableThemes.length === 0) {
                    // No more themes to try
                    break;
                }
                
                // Pick a random theme from available ones
                const randomIndex = Math.floor(Math.random() * availableThemes.length);
                const selectedTheme = availableThemes[randomIndex];
                attemptedThemes.add(selectedTheme.name);
                
                if (selectedTheme.suggestions[aspect] && selectedTheme.suggestions[aspect].trim() !== '') {
                    // Found a theme with this attribute
                    aspectState.mode = 'suggest';
                    aspectState.editedText = selectedTheme.suggestions[aspect].trim();
                    usedThemes.add(selectedTheme.name);
                    found = true;
                    break;
                }
                
                attempts++;
            }
            
            // If not found after 4 attempts, fall back to global if available
            if (!found) {
                if (globalDefaults[aspect] && globalDefaults[aspect].trim() !== '') {
                    aspectState.mode = 'global';
                    aspectState.editedText = globalDefaults[aspect];
                } else {
                    // Skip it (keep as is or set to empty)
                    aspectState.mode = defaultMode;
                    aspectState.editedText = '';
                }
            }
        }
    });
    
    // Rebuild aspect cards to reflect new values
    buildAspectCards();
    attachEventListeners();
    
    // Generate the prompt
    generatePrompt();
    
    // Scroll to output
    const outputTextarea = document.getElementById('output-textarea');
    if (outputTextarea) {
        setTimeout(() => {
            outputTextarea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            outputTextarea.focus();
            outputTextarea.select();
        }, 100);
    }
    
    // Show visual feedback
    const btn = document.getElementById('random-prompt-btn');
    if (btn) {
        btn.classList.add('btn-warning');
        btn.classList.remove('btn-outline-warning');
        setTimeout(() => {
            btn.classList.remove('btn-warning');
            btn.classList.add('btn-outline-warning');
        }, 500);
    }
}

function pickRandomTheme() {
    if (themes.length === 0) {
        alert('No themes available!');
        return; // No themes available
    }
    
    // Pick a random theme (excluding "None")
    const randomIndex = Math.floor(Math.random() * themes.length);
    const randomTheme = themes[randomIndex];
    
    // Set the selected theme in dropdown
    const themeSelect = document.getElementById('theme-select');
    if (themeSelect) {
        themeSelect.value = randomTheme.name;
        
        // Update app state and refresh suggestions
        appState.currentTheme = randomTheme.name;
        updateThemeSuggestions();
        
        // Add a visual feedback (brief animation)
        const btn = document.getElementById('random-theme-btn');
        if (btn) {
            btn.classList.add('btn-primary');
            btn.classList.remove('btn-outline-primary');
            setTimeout(() => {
                btn.classList.remove('btn-primary');
                btn.classList.add('btn-outline-primary');
            }, 300);
        }
    }
}

function attachAspectListeners(aspect) {
    const cardId = aspect.replace(/\s+/g, '-').toLowerCase();
    
    // Radio buttons
    const radios = document.querySelectorAll(`input[name="${cardId}-mode"]`);
    radios.forEach(radio => {
        // Remove old listeners and add new one
        radio.removeEventListener('change', radio._handler);
        radio._handler = (e) => {
            if (e.target.checked) {
                handleModeChange(aspect, e.target.value);
            }
        };
        radio.addEventListener('change', radio._handler);
    });
    
    // Textarea input
    const textarea = document.getElementById(`${cardId}-textarea`);
    if (textarea) {
        textarea.removeEventListener('input', textarea._handler);
        textarea._handler = (e) => {
            appState.aspects[aspect].editedText = e.target.value;
        };
        textarea.addEventListener('input', textarea._handler);
    }
    
    // Edit button (for suggest mode)
    const editBtn = document.querySelector(`.edit-aspect-btn[data-aspect="${aspect}"]`);
    if (editBtn) {
        editBtn.removeEventListener('click', editBtn._handler);
        editBtn._handler = () => {
            enableEditMode(aspect);
        };
        editBtn.addEventListener('click', editBtn._handler);
    }
    
    // Reset to Global button
    const resetGlobalBtn = document.querySelector(`.reset-to-global-btn[data-aspect="${aspect}"]`);
    if (resetGlobalBtn) {
        resetGlobalBtn.removeEventListener('click', resetGlobalBtn._handler);
        resetGlobalBtn._handler = () => {
            resetToGlobal(aspect);
        };
        resetGlobalBtn.addEventListener('click', resetGlobalBtn._handler);
    }
    
    // Reset to Suggest button
    const resetSuggestBtn = document.querySelector(`.reset-to-suggest-btn[data-aspect="${aspect}"]`);
    if (resetSuggestBtn) {
        resetSuggestBtn.removeEventListener('click', resetSuggestBtn._handler);
        resetSuggestBtn._handler = () => {
            resetToSuggest(aspect);
        };
        resetSuggestBtn.addEventListener('click', resetSuggestBtn._handler);
    }
}

function enableEditMode(aspect) {
    const aspectState = appState.aspects[aspect];
    aspectState.isEditing = true;
    rebuildAspectCard(aspect);
}

function resetToGlobal(aspect) {
    const aspectState = appState.aspects[aspect];
    if (aspectState.originalGlobal) {
        aspectState.editedText = aspectState.originalGlobal;
        const cardId = aspect.replace(/\s+/g, '-').toLowerCase();
        const textarea = document.getElementById(`${cardId}-textarea`);
        if (textarea) {
            textarea.value = aspectState.originalGlobal;
        }
    }
}

function resetToSuggest(aspect) {
    const aspectState = appState.aspects[aspect];
    const themeSuggestion = getThemeSuggestion(aspect);
    if (themeSuggestion) {
        aspectState.originalTheme = themeSuggestion;
        aspectState.editedText = themeSuggestion;
        const cardId = aspect.replace(/\s+/g, '-').toLowerCase();
        const textarea = document.getElementById(`${cardId}-textarea`);
        if (textarea) {
            textarea.value = themeSuggestion;
            textarea.setAttribute('data-original-theme', themeSuggestion);
        }
    }
}

function handleModeChange(aspect, mode) {
    const aspectState = appState.aspects[aspect];
    aspectState.mode = mode;
    aspectState.isEditing = false; // Reset editing state on mode change
    
    // Rebuild card to update UI
    rebuildAspectCard(aspect);
}

function rebuildAspectCard(aspect) {
    const cardId = aspect.replace(/\s+/g, '-').toLowerCase();
    const oldCard = document.getElementById(`aspect-${cardId}`);
    
    // If card doesn't exist yet, skip rebuilding (cards haven't been created)
    if (!oldCard) {
        console.warn(`Card for aspect "${aspect}" not found, skipping rebuild`);
        return;
    }
    
    // Double-check parentNode exists before accessing
    if (!oldCard.parentNode) {
        console.warn(`Card for aspect "${aspect}" has no parent, cannot replace`);
        return;
    }
    
    try {
        const newCard = createAspectCard(aspect);
        oldCard.parentNode.replaceChild(newCard, oldCard);
        
        // Reattach event listeners
        attachAspectListeners(aspect);
    } catch (error) {
        console.error(`Error rebuilding card for aspect "${aspect}":`, error);
    }
}

function updateThemeSuggestions() {
    // When theme changes, update suggest mode values if they're currently selected
    // Only update if cards have been built
    const container = document.getElementById('aspects-container');
    if (!container || container.children.length === 0) {
        // Cards haven't been built yet, skip
        return;
    }
    
    ASPECTS.forEach(aspect => {
        const aspectState = appState.aspects[aspect];
        if (aspectState && aspectState.mode === 'suggest') {
            const themeSuggestion = getThemeSuggestion(aspect);
            if (themeSuggestion) {
                aspectState.originalTheme = themeSuggestion;
                if (!aspectState.isEditing) {
                    aspectState.editedText = themeSuggestion;
                }
            }
            // Rebuild card to update preview/textarea (only if card exists)
            // This should be safe because we check container.children.length above
            rebuildAspectCard(aspect);
        }
    });
}

function getThemeSuggestion(aspect) {
    if (!appState.currentTheme) return null;
    
    const theme = themes.find(t => t.name === appState.currentTheme);
    if (!theme || !theme.suggestions) return null;
    
    return theme.suggestions[aspect] || null;
}

// Remove old resetAspect function - replaced by resetToGlobal and resetToSuggest

function resetAll() {
    if (!confirm('Are you sure you want to reset all aspects to their original values? This will discard all edits.')) {
        return;
    }
    
    // Reset theme selection (select first theme if available)
    const themeSelect = document.getElementById('theme-select');
    if (themeSelect && themes.length > 0) {
        themeSelect.value = themes[0].name;
        appState.currentTheme = themes[0].name;
    } else {
        themeSelect.value = '';
        appState.currentTheme = '';
    }
    
    // Reset all aspects to default modes and original values
    ASPECTS.forEach(aspect => {
        const aspectState = appState.aspects[aspect];
        const defaultMode = DEFAULT_MODES[aspect] || 'global';
        aspectState.mode = defaultMode;
        aspectState.isEditing = false;
        
        if (defaultMode === 'global' && aspectState.originalGlobal) {
            aspectState.editedText = aspectState.originalGlobal;
        } else {
            aspectState.editedText = '';
        }
        aspectState.originalTheme = '';
    });
    
    // Rebuild UI
    buildAspectCards();
    attachEventListeners();
    
    // Clear output
    document.getElementById('output-textarea').value = '';
}

// ============================================
// PROMPT GENERATION LOGIC
// ============================================
function generatePrompt() {
    const promptParts = [];
    
    ASPECTS.forEach(aspect => {
        const aspectState = appState.aspects[aspect];
        let aspectText = '';
        
        // Skip AI Decide mode entirely
        if (aspectState.mode === 'ai-decide') {
            return; // Skip this aspect
        }
        
        switch (aspectState.mode) {
            case 'global':
                aspectText = aspectState.editedText.trim();
                break;
                
            case 'suggest':
                aspectText = aspectState.editedText.trim();
                break;
                
            case 'custom':
                aspectText = aspectState.editedText.trim();
                break;
        }
        
        // Only add non-empty results (no labels, just the text)
        if (aspectText) {
            promptParts.push(aspectText);
        }
    });
    
    const finalPrompt = promptParts.join('\n\n');
    document.getElementById('output-textarea').value = finalPrompt;
}

function copyToClipboard() {
    const output = document.getElementById('output-textarea');
    output.select();
    output.setSelectionRange(0, 99999); // For mobile devices
    
    try {
        navigator.clipboard.writeText(output.value).then(() => {
            // Show feedback
            const copyBtn = document.getElementById('copy-btn');
            const originalHTML = copyBtn.innerHTML;
            copyBtn.innerHTML = '<i class="bi bi-check-circle"></i> Copied!';
            copyBtn.classList.remove('btn-success');
            copyBtn.classList.add('btn-primary');
            
            setTimeout(() => {
                copyBtn.innerHTML = originalHTML;
                copyBtn.classList.remove('btn-primary');
                copyBtn.classList.add('btn-success');
            }, 2000);
        }).catch(err => {
            // Fallback for older browsers
            document.execCommand('copy');
            alert('Copied to clipboard!');
        });
    } catch (err) {
        console.error('Failed to copy:', err);
        alert('Failed to copy to clipboard');
    }
}

// ============================================
// JUMP TO PROMPT FUNCTIONALITY
// ============================================
function jumpToPrompt() {
    // Generate prompt first
    generatePrompt();
    
    // Get output section
    const outputSection = document.getElementById('output-textarea');
    const outputContainer = outputSection.closest('.output-section');
    
    // Scroll to output section
    if (outputContainer) {
        outputContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
        outputSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    
    // Focus the textarea and copy after scroll
    setTimeout(() => {
        outputSection.focus();
        outputSection.select();
        outputSection.setSelectionRange(0, 99999);
        
        // Copy to clipboard
        try {
            navigator.clipboard.writeText(outputSection.value).then(() => {
                // Show feedback
                const btn = document.getElementById('jump-to-prompt-btn');
                const originalHTML = btn.innerHTML;
                btn.innerHTML = '<i class="bi bi-check-circle"></i>';
                btn.classList.remove('btn-outline-success');
                btn.classList.add('btn-success');
                
                setTimeout(() => {
                    btn.innerHTML = originalHTML;
                    btn.classList.remove('btn-success');
                    btn.classList.add('btn-outline-success');
                }, 2000);
            }).catch(() => {
                // Fallback
                document.execCommand('copy');
                alert('Prompt copied to clipboard!');
            });
        } catch (err) {
            document.execCommand('copy');
            alert('Prompt copied to clipboard!');
        }
    }, 500);
}

// ============================================
// SETTINGS MENU FUNCTIONALITY
// ============================================
let originalGlobalDefaults = {};
let originalThemes = [];

function showSettingsPage() {
    // Hide main page, show settings page
    document.getElementById('main').style.display = 'none';
    document.getElementById('settings').style.display = 'block';
    document.getElementById('settings-link').style.display = 'none';
    document.getElementById('home-link').style.display = 'inline-block';
    
    // Store original data
    originalGlobalDefaults = JSON.parse(JSON.stringify(globalDefaults));
    originalThemes = JSON.parse(JSON.stringify(themes));
    
    // Build global fields
    buildGlobalFields();
    
    // Populate theme selector
    populateThemeSelectorEdit();
    
    // Build attributes list (in case user goes to attributes tab)
    buildAttributesList();
    
    // Attach settings listeners
    attachSettingsListeners();
}

function showMainPage() {
    // Show main page, hide settings page
    document.getElementById('main').style.display = 'block';
    document.getElementById('settings').style.display = 'none';
    document.getElementById('settings-link').style.display = 'inline-block';
    document.getElementById('home-link').style.display = 'none';
    
    // Automatically select a random theme when home is clicked
    if (themes.length > 0) {
        pickRandomTheme();
    }
}

function buildGlobalFields() {
    const container = document.getElementById('global-fields-container');
    container.innerHTML = '';
    
    // Get all aspects (including any custom ones that might have been added)
    const allAspects = [...new Set([...ASPECTS, ...Object.keys(globalDefaults)])];
    
    allAspects.forEach(aspect => {
        const fieldGroup = document.createElement('div');
        fieldGroup.className = 'mb-3';
        fieldGroup.innerHTML = `
            <label class="form-label fw-bold">${aspect}:</label>
            <textarea 
                id="global-${aspect.replace(/\s+/g, '-').toLowerCase()}" 
                class="form-control" 
                rows="2"
                data-aspect="${aspect}"
            >${globalDefaults[aspect] || ''}</textarea>
        `;
        container.appendChild(fieldGroup);
    });
}

function populateThemeSelectorEdit() {
    const themeSelectorEdit = document.getElementById('theme-selector-edit');
    if (!themeSelectorEdit) return;
    
    const currentValue = themeSelectorEdit.value;
    themeSelectorEdit.innerHTML = '<option value="">Select a theme...</option>';
    
    // Sort themes alphabetically, but put temp themes at the end
    const tempThemes = themes.filter(t => t.name.startsWith('__NEW_THEME_'));
    const regularThemes = themes.filter(t => !t.name.startsWith('__NEW_THEME_'));
    const sortedRegularThemes = [...regularThemes].sort((a, b) => a.name.localeCompare(b.name));
    const allSortedThemes = [...sortedRegularThemes, ...tempThemes];
    
    allSortedThemes.forEach(theme => {
        const option = document.createElement('option');
        option.value = theme.name;
        // Show "New Theme" for temporary themes
        option.textContent = theme.name.startsWith('__NEW_THEME_') ? '[New Theme]' : theme.name;
        themeSelectorEdit.appendChild(option);
    });
    
    // Restore selection if it existed
    if (currentValue) {
        themeSelectorEdit.value = currentValue;
    }
}

function buildThemeFields(themeName) {
    const container = document.getElementById('theme-fields-container');
    const theme = themes.find(t => t.name === themeName);
    
    if (!theme) {
        container.style.display = 'none';
        return;
    }
    
    container.style.display = 'block';
    
    // Set theme name (but if it's a temp name starting with __NEW_THEME_, show blank)
    const nameInput = document.getElementById('theme-name-input');
    if (nameInput) {
        if (theme.name.startsWith('__NEW_THEME_')) {
            nameInput.value = '';
            nameInput.placeholder = 'Enter theme name...';
        } else {
            nameInput.value = theme.name;
            nameInput.placeholder = 'Theme Name';
        }
    }
    
    // Build suggestion fields
    const suggestionsContainer = document.getElementById('theme-suggestions-container');
    suggestionsContainer.innerHTML = '';
    
    // Get all aspects (including any custom ones)
    const allAspects = [...new Set([...ASPECTS, ...Object.keys(theme.suggestions || {}), ...Object.keys(globalDefaults)])];
    
    allAspects.forEach(aspect => {
        const fieldGroup = document.createElement('div');
        fieldGroup.className = 'mb-3';
        fieldGroup.innerHTML = `
            <label class="form-label fw-bold">${aspect}:</label>
            <textarea 
                id="theme-${themeName.replace(/\s+/g, '-').toLowerCase()}-${aspect.replace(/\s+/g, '-').toLowerCase()}" 
                class="form-control" 
                rows="2"
                data-aspect="${aspect}"
            >${theme.suggestions && theme.suggestions[aspect] ? theme.suggestions[aspect] : ''}</textarea>
        `;
        suggestionsContainer.appendChild(fieldGroup);
    });
}

function attachSettingsListeners() {
    // Global settings
    const saveGlobalBtn = document.getElementById('save-global-btn');
    const downloadGlobalBtn = document.getElementById('download-global-btn');
    
    if (saveGlobalBtn) {
        saveGlobalBtn.onclick = saveGlobalDefaults;
    }
    if (downloadGlobalBtn) {
        downloadGlobalBtn.onclick = downloadGlobalJSON;
    }
    
    // Theme settings
    const themeSelectorEdit = document.getElementById('theme-selector-edit');
    const newThemeBtn = document.getElementById('new-theme-btn');
    const saveThemeBtn = document.getElementById('save-theme-btn');
    const deleteThemeBtn = document.getElementById('delete-theme-btn');
    
    if (themeSelectorEdit) {
        themeSelectorEdit.onchange = handleThemeSelectChange;
    }
    if (newThemeBtn) {
        newThemeBtn.addEventListener('click', function(e) {
            e.preventDefault();
            createNewTheme();
        });
    }
    if (saveThemeBtn) {
        saveThemeBtn.onclick = saveTheme;
    }
    if (deleteThemeBtn) {
        deleteThemeBtn.onclick = deleteTheme;
    }
    
    // Attributes settings
    const addAttributeBtn = document.getElementById('add-attribute-btn');
    if (addAttributeBtn) {
        addAttributeBtn.addEventListener('click', function(e) {
            e.preventDefault();
            addAttribute();
        });
    }
    
    // Import theme settings
    const importThemeBtn = document.getElementById('import-theme-btn');
    const clearImportBtn = document.getElementById('clear-import-btn');
    const copyImportExampleBtn = document.getElementById('copy-import-example-btn');
    
    if (importThemeBtn) {
        importThemeBtn.addEventListener('click', function(e) {
            e.preventDefault();
            importSingleTheme();
        });
    }
    
    if (clearImportBtn) {
        clearImportBtn.addEventListener('click', function(e) {
            e.preventDefault();
            clearImport();
        });
    }
    
    if (copyImportExampleBtn) {
        copyImportExampleBtn.addEventListener('click', function(e) {
            e.preventDefault();
            copyImportExample();
        });
    }
    
    // Download all
    const downloadAllBtn = document.getElementById('download-all-btn');
    if (downloadAllBtn) {
        downloadAllBtn.onclick = downloadAllJSON;
    }
    
    // Build attributes list when attributes tab is shown
    const attributesTab = document.getElementById('attributes-tab');
    if (attributesTab) {
        attributesTab.addEventListener('shown.bs.tab', () => {
            buildAttributesList();
        });
        
        // Also attach when tab is clicked (before shown)
        attributesTab.addEventListener('click', () => {
            setTimeout(() => {
                buildAttributesList();
            }, 150);
        });
    }
    
    // Use event delegation for add attribute button
    const settingsContainer = document.getElementById('settings');
    if (settingsContainer) {
        settingsContainer.addEventListener('click', function(e) {
            if (e.target && e.target.id === 'add-attribute-btn') {
                e.preventDefault();
                e.stopPropagation();
                addAttribute();
            } else if (e.target && e.target.closest('#add-attribute-btn')) {
                e.preventDefault();
                e.stopPropagation();
                addAttribute();
            }
        });
    }
    
    // Use event delegation for new theme button
    if (settingsContainer) {
        settingsContainer.addEventListener('click', function(e) {
            if (e.target && e.target.id === 'new-theme-btn') {
                e.preventDefault();
                e.stopPropagation();
                createNewTheme();
            } else if (e.target && e.target.closest('#new-theme-btn')) {
                e.preventDefault();
                e.stopPropagation();
                createNewTheme();
            }
        });
    }
}

function reattachAttributeListeners() {
    const addAttributeBtn = document.getElementById('add-attribute-btn');
    if (addAttributeBtn) {
        // Remove all existing listeners by replacing the button
        const oldBtn = addAttributeBtn;
        const newBtn = oldBtn.cloneNode(true);
        if (oldBtn.parentNode) {
            oldBtn.parentNode.replaceChild(newBtn, oldBtn);
        }
        // Add new listener
        newBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('Add attribute button clicked');
            addAttribute();
        });
    }
}

function buildAttributesList() {
    const container = document.getElementById('attributes-list-container');
    if (!container) return;
    
    container.innerHTML = '';
    
    // Get all unique attributes from global defaults and all themes
    const allAttributes = new Set();
    
    // Add from global defaults
    Object.keys(globalDefaults).forEach(attr => allAttributes.add(attr));
    
    // Add from all themes
    themes.forEach(theme => {
        if (theme.suggestions) {
            Object.keys(theme.suggestions).forEach(attr => allAttributes.add(attr));
        }
    });
    
    // Add from ASPECTS array (original 15)
    ASPECTS.forEach(attr => allAttributes.add(attr));
    
    // Convert to sorted array
    const sortedAttributes = Array.from(allAttributes).sort();
    
    if (sortedAttributes.length === 0) {
        container.innerHTML = '<p class="text-muted">No attributes found. Add your first attribute!</p>';
        return;
    }
    
    // Create list
    sortedAttributes.forEach(attribute => {
        const attributeItem = document.createElement('div');
        attributeItem.className = 'card mb-2';
        attributeItem.innerHTML = `
            <div class="card-body d-flex justify-content-between align-items-center">
                <div>
                    <strong>${attribute}</strong>
                    <small class="text-muted d-block">
                        ${globalDefaults[attribute] ? 'Has global default' : 'No global default'} | 
                        Used in ${themes.filter(t => t.suggestions && t.suggestions[attribute] !== undefined).length} theme(s)
                    </small>
                </div>
                <button class="btn btn-danger btn-sm remove-attribute-btn" data-attribute="${attribute}">
                    <i class="bi bi-trash"></i> Remove
                </button>
            </div>
        `;
        container.appendChild(attributeItem);
    });
    
    // Attach remove listeners
    container.querySelectorAll('.remove-attribute-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const attribute = btn.getAttribute('data-attribute');
            removeAttribute(attribute);
        });
    });
    
    // Reattach add button listener after building list
    setTimeout(() => {
        reattachAttributeListeners();
    }, 50);
}

function addAttribute() {
    const attributeName = prompt('Enter new attribute name:');
    if (!attributeName || !attributeName.trim()) {
        return;
    }
    
    const trimmedName = attributeName.trim();
    
    // Check if attribute already exists in global
    if (globalDefaults.hasOwnProperty(trimmedName)) {
        alert('Attribute already exists!');
        return;
    }
    
    // Check in all themes
    const existsInTheme = themes.some(theme => 
        theme.suggestions && theme.suggestions.hasOwnProperty(trimmedName)
    );
    
    if (existsInTheme) {
        alert('Attribute already exists!');
        return;
    }
    
    // Check in ASPECTS array
    if (ASPECTS.includes(trimmedName)) {
        alert('Attribute already exists!');
        return;
    }
    
    // Add blank attribute to global defaults
    globalDefaults[trimmedName] = '';
    
    // Add blank attribute to all themes
    themes.forEach(theme => {
        if (!theme.suggestions) {
            theme.suggestions = {};
        }
        theme.suggestions[trimmedName] = '';
    });
    
    // Add to ASPECTS array
    ASPECTS.push(trimmedName);
    
    // Save custom attribute to localStorage
    const customAttrs = loadCustomAttributes();
    if (!customAttrs.includes(trimmedName)) {
        customAttrs.push(trimmedName);
        saveCustomAttributes(customAttrs);
    }
    
    // Initialize aspect state for new attribute
    if (!appState.aspects[trimmedName]) {
        appState.aspects[trimmedName] = {
            mode: 'global',
            editedText: '',
            originalGlobal: '',
            originalTheme: '',
            isEditing: false
        };
    }
    
    // Rebuild all UI elements immediately
    buildGlobalFields();
    
    // Force rebuild of attributes list - check if we're on attributes tab
    const attributesTab = document.getElementById('attributes-tab');
    const attributesPane = document.getElementById('settings-attributes');
    if (attributesTab && attributesPane && attributesPane.classList.contains('active')) {
        buildAttributesList();
        setTimeout(() => {
            reattachAttributeListeners();
        }, 50);
    } else {
        // Build anyway so it's ready when tab is shown
        buildAttributesList();
    }
    
    // If a theme is being edited, rebuild theme fields too
    const themeSelectorEdit = document.getElementById('theme-selector-edit');
    if (themeSelectorEdit && themeSelectorEdit.value) {
        buildThemeFields(themeSelectorEdit.value);
    }
    
    // Rebuild main app aspect cards
    buildAspectCards();
    attachEventListeners();
    
    alert(`Attribute "${trimmedName}" added! It will persist across sessions. Fill in the global default if needed.`);
}

function removeAttribute(attributeName) {
    if (!confirm(`Are you sure you want to remove "${attributeName}"? This will delete it from all JSONs (global defaults and all themes).`)) {
        return;
    }
    
    // Remove from global defaults
    if (globalDefaults.hasOwnProperty(attributeName)) {
        delete globalDefaults[attributeName];
    }
    
    // Remove from all themes
    themes.forEach(theme => {
        if (theme.suggestions && theme.suggestions.hasOwnProperty(attributeName)) {
            delete theme.suggestions[attributeName];
        }
    });
    
    // Remove from ASPECTS array
    const aspectIndex = ASPECTS.indexOf(attributeName);
    if (aspectIndex !== -1) {
        ASPECTS.splice(aspectIndex, 1);
    }
    
    // Update app state if this aspect was being used
    if (appState.aspects[attributeName]) {
        delete appState.aspects[attributeName];
    }
    
    // Remove from localStorage custom attributes
    const customAttrs = loadCustomAttributes();
    const filtered = customAttrs.filter(attr => attr !== attributeName);
    saveCustomAttributes(filtered);
    
    // Rebuild all fields and lists
    buildGlobalFields();
    buildAttributesList();
    
    // If a theme is being edited, rebuild theme fields too
    const themeSelectorEdit = document.getElementById('theme-selector-edit');
    if (themeSelectorEdit && themeSelectorEdit.value) {
        buildThemeFields(themeSelectorEdit.value);
    }
    
    // Rebuild main app aspect cards
    buildAspectCards();
    attachEventListeners();
    
    alert(`Attribute "${attributeName}" removed! The change will persist across sessions.`);
}

function handleThemeSelectChange() {
    const themeSelectorEdit = document.getElementById('theme-selector-edit');
    const themeName = themeSelectorEdit.value;
    
    if (themeName) {
        buildThemeFields(themeName);
    } else {
        document.getElementById('theme-fields-container').style.display = 'none';
    }
}

function saveGlobalDefaults() {
    // Collect values from form fields
    const fields = document.querySelectorAll('#global-fields-container textarea');
    const newGlobals = {};
    
    fields.forEach(field => {
        const aspect = field.getAttribute('data-aspect');
        if (aspect) {
            newGlobals[aspect] = field.value.trim();
        }
    });
    
    // Update in memory
    globalDefaults = newGlobals;
    
    // Update original global values in aspect states
    Object.keys(globalDefaults).forEach(aspect => {
        if (!appState.aspects[aspect]) {
            appState.aspects[aspect] = {
                mode: 'global',
                editedText: '',
                originalGlobal: '',
                originalTheme: '',
                isEditing: false
            };
        }
        appState.aspects[aspect].originalGlobal = globalDefaults[aspect];
        if (appState.aspects[aspect].mode === 'global') {
            appState.aspects[aspect].editedText = globalDefaults[aspect];
        }
    });
    
    // Update ASPECTS array if new aspects were added
    const allAspects = Object.keys(globalDefaults);
    allAspects.forEach(aspect => {
        if (!ASPECTS.includes(aspect)) {
            ASPECTS.push(aspect);
        }
    });
    
    // Rebuild cards to reflect changes
    buildAspectCards();
    attachEventListeners();
    
    // Auto-download updated JSON file to persist changes
    downloadGlobalJSON();
    
    alert('Global defaults saved successfully! JSON file downloaded - replace your global.json with the downloaded file to persist changes.');
}

function downloadGlobalJSON() {
    const dataStr = JSON.stringify(globalDefaults, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'global.json';
    link.click();
    URL.revokeObjectURL(url);
}

function resetGlobalDefaults() {
    if (confirm('Reset global defaults to original values? This will discard all changes.')) {
        globalDefaults = JSON.parse(JSON.stringify(originalGlobalDefaults));
        const globalEditor = document.getElementById('global-json-editor');
        if (globalEditor) {
            globalEditor.value = JSON.stringify(globalDefaults, null, 2);
        }
    }
}

function createNewTheme() {
    // Create a temporary new theme with unique temporary name
    const tempThemeName = `__NEW_THEME_${Date.now()}__`;
    
    // Create new theme with all aspects (blank)
    const newTheme = {
        name: tempThemeName, // Temporary name - user will fill actual name
        suggestions: {}
    };
    
    // Add all aspects with empty strings
    const allAspects = [...new Set([...ASPECTS, ...Object.keys(globalDefaults)])];
    allAspects.forEach(aspect => {
        newTheme.suggestions[aspect] = '';
    });
    
    // Add to themes array temporarily
    themes.push(newTheme);
    
    // Update dropdown in settings
    populateThemeSelectorEdit();
    
    // Update main theme selector
    populateThemeDropdown();
    
    // Select the new theme in edit dropdown and show fields
    const themeSelectorEdit = document.getElementById('theme-selector-edit');
    if (themeSelectorEdit) {
        // Select the last item (the new theme)
        themeSelectorEdit.selectedIndex = themeSelectorEdit.options.length - 1;
        
        // Trigger change to show fields
        handleThemeSelectChange();
        
        // Clear the name field to show it's blank (user needs to enter name)
        const themeNameInput = document.getElementById('theme-name-input');
        if (themeNameInput) {
            themeNameInput.value = '';
            themeNameInput.focus();
            themeNameInput.placeholder = 'Enter theme name...';
        }
    }
}

function saveTheme() {
    const themeSelectorEdit = document.getElementById('theme-selector-edit');
    if (!themeSelectorEdit || !themeSelectorEdit.value) {
        alert('Please select a theme to save!');
        return;
    }
    
    const oldThemeName = themeSelectorEdit.value;
    const themeNameInput = document.getElementById('theme-name-input');
    const newThemeName = themeNameInput.value.trim();
    
    if (!newThemeName) {
        alert('Theme name cannot be empty! Please enter a theme name.');
        themeNameInput.focus();
        return;
    }
    
    // Find existing theme
    const existingIndex = themes.findIndex(t => t.name === oldThemeName);
    const theme = themes[existingIndex];
    
    if (!theme) {
        alert('Theme not found!');
        return;
    }
    
    // Check if new name conflicts with another theme (if name changed)
    if (newThemeName !== oldThemeName) {
        const nameConflict = themes.find(t => t.name === newThemeName && t !== theme);
        if (nameConflict) {
            alert(`Theme "${newThemeName}" already exists! Please choose a different name.`);
            themeNameInput.focus();
            return;
        }
    }
    
    // Collect values from form fields
    const fields = document.querySelectorAll('#theme-suggestions-container textarea');
    const suggestions = {};
    
    fields.forEach(field => {
        const aspect = field.getAttribute('data-aspect');
        if (aspect) {
            suggestions[aspect] = field.value.trim();
        }
    });
    
    // Update theme
    theme.name = newThemeName;
    theme.suggestions = suggestions;
    
    // Update theme selector dropdowns
    populateThemeDropdown();
    populateThemeSelectorEdit();
    
    // Select the updated theme
    themeSelectorEdit.value = newThemeName;
    
    // If this theme is currently selected in main app, update suggestions
    if (appState.currentTheme === oldThemeName || appState.currentTheme === newThemeName) {
        appState.currentTheme = newThemeName;
        updateThemeSuggestions();
    }
    
    // Rebuild fields with new name
    buildThemeFields(newThemeName);
    
    // Save to localStorage (persist custom theme)
    saveCustomThemeToStorage(theme);
    
    // Download ONLY this theme's JSON (not all themes)
    downloadSingleThemeJSON(theme);
    
    // Remove any other temporary themes (unsaved)
    cleanupTemporaryThemes();
    
    alert(`Theme "${newThemeName}" saved successfully! It will persist across sessions. JSON file also downloaded.`);
}

function cleanupTemporaryThemes() {
    // Remove all temporary themes that weren't saved
    themes = themes.filter(t => !t.name.startsWith('__NEW_THEME_'));
    
    // Update dropdowns
    populateThemeDropdown();
    populateThemeSelectorEdit();
    
    // If no theme is selected and we cleaned up, hide fields
    const themeSelectorEdit = document.getElementById('theme-selector-edit');
    if (themeSelectorEdit && !themeSelectorEdit.value) {
        const fieldsContainer = document.getElementById('theme-fields-container');
        if (fieldsContainer) {
            fieldsContainer.style.display = 'none';
        }
    }
}

function saveCustomThemeToStorage(theme) {
    // Get existing custom themes
    const customThemes = loadCustomThemes();
    
    // Check if theme already exists in custom themes
    const existingIndex = customThemes.findIndex(t => t.name === theme.name);
    
    if (existingIndex !== -1) {
        // Update existing
        customThemes[existingIndex] = theme;
    } else {
        // Add new
        customThemes.push(theme);
    }
    
    // Save to localStorage
    saveCustomThemes(customThemes);
}

function removeCustomThemeFromStorage(themeName) {
    const customThemes = loadCustomThemes();
    const filtered = customThemes.filter(t => t.name !== themeName);
    saveCustomThemes(filtered);
}

function downloadSingleThemeJSON(theme) {
    const themeJson = [theme]; // Wrap in array for import compatibility
    const dataStr = JSON.stringify(themeJson, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${theme.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_theme.json`;
    link.click();
    URL.revokeObjectURL(url);
}

function updateThemeSelectorEdit() {
    const themeSelectorEdit = document.getElementById('theme-selector-edit');
    if (!themeSelectorEdit) return;
    
    const currentValue = themeSelectorEdit.value;
    themeSelectorEdit.innerHTML = '<option value="">Select a theme...</option>';
    themes.forEach(theme => {
        const option = document.createElement('option');
        option.value = theme.name;
        option.textContent = theme.name;
        themeSelectorEdit.appendChild(option);
    });
    themeSelectorEdit.value = currentValue;
}

function copyThemeJSON() {
    const themeSelector = document.getElementById('theme-selector-edit');
    const themeName = themeSelector?.value;
    
    if (!themeName) {
        alert('Please select a theme to copy');
        return;
    }
    
    const theme = themes.find(t => t.name === themeName);
    if (theme) {
        const jsonStr = JSON.stringify(theme, null, 2);
        navigator.clipboard.writeText(jsonStr).then(() => {
            alert('Theme JSON copied to clipboard!');
        }).catch(() => {
            // Fallback
            const textarea = document.createElement('textarea');
            textarea.value = jsonStr;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            alert('Theme JSON copied to clipboard!');
        });
    }
}

function copyTemplateJSON() {
    const template = {
        name: 'Theme Name',
        suggestions: {}
    };
    
    // Add all 15 aspects
    ASPECTS.forEach(aspect => {
        template.suggestions[aspect] = 'Your suggestion text here';
    });
    
    const jsonStr = JSON.stringify(template, null, 2);
    
    navigator.clipboard.writeText(jsonStr).then(() => {
        alert('Template JSON copied to clipboard! Paste it in ChatGPT and ask it to fill in based on your description.');
    }).catch(() => {
        // Fallback
        const textarea = document.createElement('textarea');
        textarea.value = jsonStr;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        alert('Template JSON copied to clipboard!');
    });
}

function deleteTheme() {
    const themeSelector = document.getElementById('theme-selector-edit');
    const themeName = themeSelector?.value;
    
    if (!themeName) {
        alert('Please select a theme to delete');
        return;
    }
    
    if (confirm(`Delete theme "${themeName}"? This cannot be undone.`)) {
        const index = themes.findIndex(t => t.name === themeName);
        if (index !== -1) {
            themes.splice(index, 1);
            
            // Remove from localStorage (custom themes only - original themes are in JSON)
            removeCustomThemeFromStorage(themeName);
            
            // Update dropdowns
            populateThemeDropdown();
            populateThemeSelectorEdit();
            
            // Clear editor
            const themeEditor = document.getElementById('theme-json-editor');
            if (themeEditor) themeEditor.value = '';
            
            // Hide fields container
            const fieldsContainer = document.getElementById('theme-fields-container');
            if (fieldsContainer) {
                fieldsContainer.style.display = 'none';
            }
            
            // Clear selector
            if (themeSelector) {
                themeSelector.value = '';
            }
            
            // If this was the selected theme, clear selection
            if (appState.currentTheme === themeName) {
                const themeSelect = document.getElementById('theme-select');
                if (themeSelect) themeSelect.value = '';
                appState.currentTheme = '';
                updateThemeSuggestions();
            }
            
            alert(`Theme "${themeName}" deleted successfully! The change will persist across sessions.`);
        }
    }
}

function importSingleTheme() {
    try {
        const importEditor = document.getElementById('import-json-editor');
        if (!importEditor) return;
        
        const themeJson = importEditor.value.trim();
        
        if (!themeJson) {
            alert('Please paste JSON in the import field');
            return;
        }
        
        // Parse JSON
        let importedThemes;
        try {
            importedThemes = JSON.parse(themeJson);
        } catch (parseError) {
            throw new Error('Invalid JSON format: ' + parseError.message);
        }
        
        // Handle both array format and single object format
        const themeArray = Array.isArray(importedThemes) ? importedThemes : [importedThemes];
        
        if (themeArray.length === 0) {
            alert('No theme found in JSON');
            return;
        }
        
        // Import first theme (if multiple, only import first)
        const importedTheme = themeArray[0];
        
        // Validate structure
        if (!importedTheme) {
            throw new Error('Theme object is missing');
        }
        if (!importedTheme.name || typeof importedTheme.name !== 'string') {
            throw new Error('Theme must have a name (string). Found: ' + typeof importedTheme.name);
        }
        if (!importedTheme.suggestions || typeof importedTheme.suggestions !== 'object' || Array.isArray(importedTheme.suggestions)) {
            throw new Error('Theme must have suggestions (object). Found: ' + typeof importedTheme.suggestions);
        }
        
        const themeName = importedTheme.name.trim();
        
        if (!themeName) {
            throw new Error('Theme name cannot be empty');
        }
        
        // Ensure all aspects are included (add blank ones if missing)
        const allAspects = [...new Set([...ASPECTS, ...Object.keys(globalDefaults)])];
        allAspects.forEach(aspect => {
            if (!(aspect in importedTheme.suggestions)) {
                importedTheme.suggestions[aspect] = '';
            }
        });
        
        // Find existing theme by name (name-wise matching)
        const existingIndex = themes.findIndex(t => t.name === themeName);
        
        if (existingIndex !== -1) {
            // Update existing theme (name match)
            themes[existingIndex] = importedTheme;
            alert(`Theme "${themeName}" updated! (Matched by name)`);
        } else {
            // Add new theme
            themes.push(importedTheme);
            alert(`Theme "${themeName}" imported successfully! (New theme added)`);
        }
        
        // Save to localStorage (persist imported theme)
        saveCustomThemeToStorage(importedTheme);
        
        // Clean up temporary themes
        cleanupTemporaryThemes();
        
        // Update dropdowns
        populateThemeDropdown();
        populateThemeSelectorEdit();
        
        // Select the imported/updated theme in edit dropdown
        const themeSelectorEdit = document.getElementById('theme-selector-edit');
        if (themeSelectorEdit) {
            themeSelectorEdit.value = themeName;
            handleThemeSelectChange();
        }
        
        // Clear import editor
        importEditor.value = '';
        
    } catch (error) {
        alert('Error importing theme:\n\n' + error.message + '\n\nMake sure the JSON is valid. It should be an array with one theme object:\n[{"name": "Theme Name", "suggestions": {...}}]');
        console.error('Import error:', error);
    }
}

function clearImport() {
    const importEditor = document.getElementById('import-json-editor');
    if (importEditor) {
        importEditor.value = '';
    }
}

function copyImportExample() {
    // Get all aspects for the example
    const allAspects = [...new Set([...ASPECTS, ...Object.keys(globalDefaults)])];
    
    // Build example theme with all aspects
    const exampleTheme = {
        name: "Example Theme",
        suggestions: {}
    };
    
    allAspects.forEach(aspect => {
        exampleTheme.suggestions[aspect] = `Your suggestion text for ${aspect} here`;
    });
    
    const exampleJson = JSON.stringify([exampleTheme], null, 2);
    
    // Create the full prompt text with example JSON
    const examplePrompt = `help me complete below Json copy pasteable for generating theme based on "Dragon based environment or something"

${exampleJson}`;
    
    // Copy to clipboard
    navigator.clipboard.writeText(examplePrompt).then(() => {
        // Also paste into the editor
        const importEditor = document.getElementById('import-json-editor');
        if (importEditor) {
            importEditor.value = exampleJson;
        }
        alert('Example prompt with JSON copied to clipboard! Paste it into ChatGPT or any AI. The JSON is also pasted in the editor.');
    }).catch(() => {
        // Fallback
        const importEditor = document.getElementById('import-json-editor');
        if (importEditor) {
            importEditor.value = exampleJson;
            importEditor.select();
            alert('Example JSON pasted into editor! Select and copy if needed.');
        }
    });
}

function downloadAllJSON() {
    // Download global.json
    downloadGlobalJSON();
    
    // Download theme.json after a short delay
    setTimeout(() => {
        const dataStr = JSON.stringify(themes, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'theme.json';
        link.click();
        URL.revokeObjectURL(url);
    }, 300);
}

// ============================================
// INITIALIZE APP ON LOAD
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    loadData();
});
