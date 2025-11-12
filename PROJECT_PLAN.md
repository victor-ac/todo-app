# Task Management Web App - Project Plan

## Project Overview
A **privacy-first** web application for visualizing and prioritizing tasks organized by themes, with multiple views for better task management and workflow tracking. All data is stored locally in encrypted files to ensure complete privacy.

## Core Requirements

### Data Models

#### Task
- **name**: string (required)
- **status**: enum (default: "pending")
  - pending
  - in progress
  - done
  - blocked
  - postponed
  - next
- **priority**: enum (default: "medium")
  - low
  - medium
  - high
  - top
- **notes**: string (supports links and references)
- **themeId**: reference to Theme (required)
- **createdAt**: timestamp
- **updatedAt**: timestamp

#### Theme
- **name**: string (required)
- **description**: string (optional)
- **color**: string (for visual organization)
- **createdAt**: timestamp
- **updatedAt**: timestamp

### Core Features

1. **Task Management**
   - Create, edit, delete tasks
   - Update task status and priority
   - Add/edit notes with link support
   - Associate tasks with themes

2. **Theme Management**
   - Create, edit, delete themes
   - Assign colors to themes
   - View tasks grouped by theme

3. **Views**
   - **Backlog**: Tasks organized by theme
   - **Consolidated View**: All tasks across all themes
   - **Ongoing View**: All "in progress" tasks with their themes

## Completed work
- Authentication: WebAuthn / Passkeys implemented (biometric, platform authenticators).
- Encryption & Storage: Web Crypto AES-GCM utilities, passkey- and password-derived keys, File System Access API + fallback upload/download.
- Persistence & Stores: Zustand stores with encrypted persistence for tasks and themes.
- CRUD: Theme and task create/edit/delete, status/priority updates, basic validations.
- Views: Theme-based view, consolidated view, ongoing view, filtering, sorting, theme color coding, search.
- Security & UX: Auto-lock, sensitive memory clearing, no-network storage, basic auth UI.

## Technical Stack Recommendations

### Frontend
- **Framework**: React with TypeScript
- **Styling**: Tailwind CSS for rapid development
- **State Management**: Zustand with persistence
- **Icons**: Lucide React or Heroicons
- **Routing**: React Router
- **Build Tool**: Vite for fast development

### Privacy-First Storage
- **Storage Method**: Local encrypted JSON files
- **Encryption**: AES-256 encryption using Web Crypto API
- **File System Access**: File System Access API (with fallback to download/upload)
- **Backup**: Manual export/import functionality
- **Security**: Password-based encryption with PBKDF2 key derivation
- **Authentication**: WebAuthn/Passkeys for biometric authentication

### Development Tools
- **Package Manager**: npm or pnpm
- **Linting**: ESLint + Prettier
- **Testing**: Vitest + React Testing Library
- **Build Tool**: Vite
- **Encryption Library**: Built-in Web Crypto API (no external dependencies)
- **Authentication**: Built-in WebAuthn API (no external dependencies)

## Project Structure
```
todo-app/
├── src/
│   ├── components/
│   │   ├── tasks/
│   │   ├── themes/
│   │   ├── views/
│   │   └── ui/
│   ├── hooks/
│   ├── types/
│   ├── utils/
│   │   ├── encryption.ts
│   │   ├── storage.ts
│   │   └── fileSystem.ts
│   ├── stores/
│   │   ├── taskStore.ts
│   │   ├── themeStore.ts
│   │   └── authStore.ts ✅
│   └── lib/
├── public/
├── docs/
└── tests/
```

## Privacy & Security Architecture

### Authentication Options

#### Primary: Passkeys (WebAuthn) ✅
- **Biometric Authentication**: Fingerprint, Face ID, Touch ID
- **Hardware Security**: Uses device's secure enclave/TPM
- **Passwordless**: No master password to remember or lose
- **Multi-device**: Sync across devices via platform (iCloud, Google, etc.)
- **Phishing Resistant**: Cannot be intercepted or replayed

#### Fallback: Master Password
- **Traditional**: Password-based authentication
- **Backup Option**: When passkeys aren't available
- **Migration Path**: Easy upgrade to passkeys

### Data Storage
- **File Format**: Encrypted JSON files (.todo extension)
- **Location**: User's local file system (selected by user)
- **Encryption**: AES-256-GCM with cryptographically secure key
- **Key Derivation**:
  - **Passkeys**: Key derived from WebAuthn credential ✅
  - **Password**: PBKDF2 with salt (100,000 iterations)
- **File Structure**:
  ```json
  {
    "version": "1.0",
    "encrypted": true,
    "authMethod": "passkey" | "password",
    "credentialId": "base64-encoded-credential-id", // for passkeys
    "salt": "base64-encoded-salt", // for passwords
    "data": "encrypted-json-data"
  }
  ```

### Security Features
- **Biometric Protection**: Passkey authentication with device biometrics ✅
- **Hardware Security**: Leverages device's secure hardware ✅
- **Auto-lock**: App locks after inactivity (configurable) ✅
- **Memory Clearing**: Sensitive data cleared from memory on lock ✅
- **No Network**: Zero network requests for data storage
- **Secure Key Handling**: Keys never stored permanently ✅
- **Fallback Auth**: Password option when passkeys unavailable

### File System Integration
- **Primary**: File System Access API (Chrome, Edge)
- **Fallback**: Download/Upload mechanism for other browsers
- **Auto-save**: Periodic encrypted saves to selected file
- **Manual Save**: User-triggered save functionality

## Implementation Phases

### Phase 1: Core Setup & Authentication (Week 1) ✅ COMPLETED
- [x] Initialize Vite + React + TypeScript project
- [x] Set up development environment
- [x] Implement WebAuthn/Passkey authentication system
- [x] Create fallback password authentication structure
- [x] Set up authentication state management
- [x] Implement basic UI components for auth

### Phase 2: Encryption & Storage (Week 2) ✅ COMPLETED
- [x] Implement encryption utilities (Web Crypto API)
- [x] Integrate encryption with passkey-derived keys
- [x] File System Access API integration
- [x] Fallback download/upload mechanism
- [x] Encrypted file save/load functionality
- [x] Auto-save mechanism

### Phase 3: Core CRUD Operations (Week 3) ✅ COMPLETED
- [x] Set up Zustand stores with encrypted persistence
- [x] Theme management (create, edit, delete)
- [x] Task management (create, edit, delete)
- [x] Basic form validations
- [x] Data persistence testing

### Phase 4: Views Implementation (Week 4) ✅ COMPLETED
- [x] Theme-based task view
- [x] Consolidated view (all tasks)
- [x] Ongoing tasks view
- [x] Task filtering and sorting
- [x] Theme color coding
- [x] Search functionality

### Phase 5: Enhanced Features & Security (Week 5)
- [ ] Rich text notes with link support
- [ ] Drag and drop for status changes
- [x] Auto-lock functionality
- [ ] Passkey management (add/remove authenticators)
- [ ] Data backup/restore with re-encryption
- [ ] Security settings and preferences

### Phase 6: Polish and Testing (Week 6)
- [ ] Comprehensive security testing
- [ ] WebAuthn compatibility testing across devices
- [ ] Encryption/decryption performance testing
- [ ] Browser compatibility testing
- [ ] Error handling and recovery
- [ ] User documentation
- [ ] Build optimization

## Browser Compatibility

### File System Access API Support
- **Supported**: Chrome 86+, Edge 86+
- **Fallback**: All modern browsers via download/upload

### Web Crypto API Support
- **Universal**: All modern browsers support AES-256-GCM
- **Fallback**: Not needed - universal support

### WebAuthn/Passkey Integration ✅

### Browser Support
- **Chrome**: 67+ (full support)
- **Firefox**: 60+ (full support)
- **Safari**: 14+ (full support, excellent on iOS/macOS)
- **Edge**: 18+ (full support)

### Platform Support
- **macOS**: Touch ID, Face ID (Safari, Chrome)
- **iOS**: Face ID, Touch ID (Safari, Chrome, Firefox)
- **Windows**: Windows Hello (Face, Fingerprint, PIN)
- **Android**: Fingerprint, Face unlock (Chrome, Firefox)

## User Experience Considerations

### First-Time Setup (Passkey) ✅
1. User opens app for first time
2. App prompts to set up passkey authentication
3. User authenticates with biometric (Face ID, Touch ID, etc.)
4. App generates and stores WebAuthn credential
5. User selects file location for encrypted data
6. Data file is created with passkey-derived encryption

### First-Time Setup (Fallback)
1. User chooses "Use Password Instead" option
2. User creates strong password
3. App derives encryption key from password
4. User selects file location
5. Data file is created with password-derived encryption

### Daily Workflow (Passkey) ✅
1. User opens app
2. App prompts for biometric authentication
3. Passkey authenticates and derives decryption key
4. App decrypts and loads data instantly
5. User works with tasks normally
6. App auto-saves encrypted changes
7. App auto-locks after inactivity

### Migration Between Auth Methods
- **Password to Passkey**: Re-encrypt data with new key
- **Passkey to Password**: Re-encrypt data with password-derived key
- **Add Additional Passkeys**: Support multiple authenticators

## Deployment Strategy

### Static Hosting
- **Recommended**: GitHub Pages, Netlify, Vercel
- **Benefits**: No server costs, fast CDN delivery
- **Requirements**: Static files only (perfect for our use case)

### Progressive Web App (PWA)
- **Offline Support**: Full functionality without internet
- **Installation**: Can be installed like native app
- **File Handling**: Register .todo file extension

## Future Enhancements (Post-MVP)
- [ ] Multiple passkey support (work device, personal device)
- [ ] Cross-device passkey sync via platform providers
- [ ] Conditional UI based on passkey availability
- [ ] Biometric authentication for individual sensitive tasks
- [ ] Recovery keys as backup authentication method
- [ ] Advanced passkey management (rename, remove)
- [ ] Encrypted cloud sync (user-controlled) with passkey protection
- [ ] Secure sharing via passkey-protected links
- [ ] Advanced backup strategies with passkey re-encryption
- [ ] Task dependencies and subtasks
- [ ] Due dates and reminders
- [ ] Time tracking
- [ ] Analytics and reporting
- [ ] Mobile app
- [ ] Team collaboration features
- [ ] Integration with external tools (GitHub, Slack, etc.)
- [ ] AI-powered task prioritization suggestions

## Privacy & Security Benefits

### Passkey Advantages ✅
- **No Passwords**: Nothing to remember, lose, or have stolen
- **Biometric Security**: Uses your unique biological features
- **Hardware Protection**: Keys stored in secure hardware (Secure Enclave, TPM)
- **Phishing Resistant**: Cannot be intercepted or replayed
- **Platform Integration**: Seamless experience across Apple/Google/Microsoft ecosystems

### Combined Privacy Benefits
- **Zero Server Storage**: Data never leaves your device
- **Hardware-Backed Security**: Encryption keys protected by secure hardware
- **Biometric Authentication**: Only you can access your data ✅
- **No Tracking**: Zero analytics, telemetry, or network requests
- **User Control**: Complete ownership of data and authentication

## Current Status

### Summary
- Phases 1–4: Completed (authentication, encryption/storage, persistence, CRUD, views).
- Phase 5: In progress — auto-lock implemented; rich text notes, drag & drop, passkey management, backup/restore and security settings remaining.
- Phase 6: Pending (testing, documentation, optimization).

### Completed dates (record)
- Phase 1 completed: August 24, 2025
- Phase 2 completed: September 1, 2025
- Phase 3 completed: September 8, 2025
- Phase 4 completed: (completed after Phase 3 — see project timeline)

---

*This plan serves as a living document and should be updated as requirements evolve or new insights are gained during development.*