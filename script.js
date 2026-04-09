document.addEventListener('DOMContentLoaded', () => {
    /* 
       DATA PRIVACY NOTE: 
       This app uses localStorage, which stores all note data locally within the user's browser.
       Data is NEVER shared across different devices or browsers. 
       Your notes stay on your device!
    */
    const hamburger = document.getElementById('hamburger');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    const newNoteBtn = document.getElementById('new-note-btn');
    const notesList = document.getElementById('notes-list');
    const editorContainer = document.getElementById('editor-container');
    const welcomeScreen = document.getElementById('welcome-screen');
    const noteTitleDisplay = document.getElementById('note-title-display');
    const noteEditor = document.getElementById('note-editor');
    const themeToggle = document.getElementById('theme-toggle');

    // Custom Modal Elements
    const customModal = document.getElementById('custom-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');
    const modalInput = document.getElementById('modal-input');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');
    const modalOkBtn = document.getElementById('modal-ok-btn');

    let notes = JSON.parse(localStorage.getItem('notes')) || [];
    let currentNoteId = localStorage.getItem('currentNoteId') || null;

    // Custom Modal Logic
    const showModal = (options) => {
        return new Promise((resolve) => {
            modalTitle.textContent = options.title || 'Easy Note';
            modalMessage.textContent = options.message || '';
            
            if (options.showInput) {
                modalInput.classList.remove('hidden');
                modalInput.value = options.defaultValue || '';
                modalInput.focus();
            } else {
                modalInput.classList.add('hidden');
            }

            modalOkBtn.textContent = options.okText || 'OK';
            modalCancelBtn.textContent = options.cancelText || 'Cancel';
            
            if (options.hideCancel) {
                modalCancelBtn.classList.add('hidden');
            } else {
                modalCancelBtn.classList.remove('hidden');
            }

            customModal.classList.remove('hidden');

            const handleOk = () => {
                cleanup();
                resolve(options.showInput ? modalInput.value : true);
            };

            const handleCancel = () => {
                cleanup();
                resolve(null);
            };

            const cleanup = () => {
                customModal.classList.add('hidden');
                modalOkBtn.removeEventListener('click', handleOk);
                modalCancelBtn.removeEventListener('click', handleCancel);
            };

            modalOkBtn.addEventListener('click', handleOk);
            modalCancelBtn.addEventListener('click', handleCancel);
            
            // Allow Enter key to confirm
            modalInput.onkeydown = (e) => {
                if (e.key === 'Enter') handleOk();
                if (e.key === 'Escape') handleCancel();
            };
        });
    };

    // Theme logic
    const toggleTheme = () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        themeToggle.querySelector('.icon').textContent = newTheme === 'dark' ? '☀️' : '🌙';
    };

    themeToggle.addEventListener('click', toggleTheme);

    // Live update title from input
    noteTitleDisplay.addEventListener('input', () => {
        if (currentNoteId) {
            const note = notes.find(n => n.id === currentNoteId);
            if (note) {
                note.title = noteTitleDisplay.value.trim() || 'Untitled Note';
                renderNotesList();
                saveToStorage();
            }
        }
    });

    // Initial theme load
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    themeToggle.querySelector('.icon').textContent = savedTheme === 'dark' ? '☀️' : '🌙';

    // Function to toggle sidebar visibility
    const toggleSidebar = () => {
        sidebar.classList.toggle('active');
        overlay.classList.toggle('active');
    };

    // Hamburger menu click listener
    hamburger.addEventListener('click', toggleSidebar);

    // Overlay click listener (closes sidebar when clicking outside)
    overlay.addEventListener('click', toggleSidebar);

    // Save notes to localStorage
    const saveToStorage = () => {
        localStorage.setItem('notes', JSON.stringify(notes));
        localStorage.setItem('currentNoteId', currentNoteId);
    };

    // Render notes list in the sidebar
    const renderNotesList = () => {
        notesList.innerHTML = '';
        notes.forEach(note => {
            const li = document.createElement('li');
            li.className = currentNoteId === note.id ? 'active' : '';
            li.dataset.id = note.id;

            const titleSpan = document.createElement('span');
            titleSpan.className = 'note-item-title';
            titleSpan.textContent = note.title;
            titleSpan.addEventListener('click', () => openNote(note.id));

            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'note-actions';

            const renameBtn = document.createElement('div');
            renameBtn.className = 'note-action-btn rename';
            renameBtn.innerHTML = '✎';
            renameBtn.title = 'Rename';
            renameBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                renameNote(note.id);
            });

            const deleteBtn = document.createElement('div');
            deleteBtn.className = 'note-action-btn delete';
            deleteBtn.innerHTML = '×';
            deleteBtn.title = 'Delete';
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteNote(note.id);
            });

            actionsDiv.appendChild(renameBtn);
            actionsDiv.appendChild(deleteBtn);
            li.appendChild(titleSpan);
            li.appendChild(actionsDiv);
            notesList.appendChild(li);
        });
    };

    // Open a specific note
    const openNote = (id) => {
        currentNoteId = id;
        const note = notes.find(n => n.id === id);
        if (note) {
            noteTitleDisplay.value = note.title;
            noteEditor.value = note.content;
            
            welcomeScreen.classList.add('hidden');
            editorContainer.classList.remove('hidden');
            
            // Hide sidebar on mobile after selection
            if (window.innerWidth <= 768) {
                toggleSidebar();
            }
            renderNotesList();
            saveToStorage();
        }
    };

    // Create a new note
    newNoteBtn.addEventListener('click', async () => {
        const noteName = await showModal({
            title: 'New Note',
            message: 'What should we call your new note?',
            showInput: true,
            okText: 'Create',
            cancelText: 'Cancel'
        });

        if (noteName !== null && noteName.trim() !== "") {
            const newNote = {
                id: Date.now().toString(),
                title: noteName.trim(),
                content: ""
            };
            notes.unshift(newNote); // Add to the beginning of the list
            currentNoteId = newNote.id;
            
            renderNotesList();
            openNote(newNote.id);
        } else if (noteName !== null) {
            showModal({
                title: 'Error',
                message: 'Note name cannot be empty!',
                hideCancel: true
            });
        }
    });

    // Delete a note
    const deleteNote = async (id) => {
        const confirmed = await showModal({
            title: 'Delete Note',
            message: 'Are you sure you want to permanently delete this note?',
            okText: 'Delete',
            cancelText: 'Keep it'
        });

        if (confirmed) {
            notes = notes.filter(n => n.id !== id);
            if (currentNoteId === id) {
                currentNoteId = null;
                editorContainer.classList.add('hidden');
                welcomeScreen.classList.remove('hidden');
            }
            renderNotesList();
            saveToStorage();
        }
    };

    // Rename a note
    const renameNote = async (id) => {
        const note = notes.find(n => n.id === id);
        if (note) {
            const newName = await showModal({
                title: 'Rename Note',
                message: 'Enter a new name for your note:',
                showInput: true,
                defaultValue: note.title,
                okText: 'Rename',
                cancelText: 'Cancel'
            });

            if (newName !== null && newName.trim() !== "") {
                note.title = newName.trim();
                if (currentNoteId === id) {
                    noteTitleDisplay.value = note.title;
                }
                renderNotesList();
                saveToStorage();
            }
        }
    };

    // Auto-save current note content
    noteEditor.addEventListener('input', () => {
        if (currentNoteId) {
            const note = notes.find(n => n.id === currentNoteId);
            if (note) {
                note.content = noteEditor.value;
                saveToStorage();
            }
        }
    });

    // Initial load
    renderNotesList();
    if (currentNoteId) {
        openNote(currentNoteId);
    }
});
