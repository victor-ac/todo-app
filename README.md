# TODO App

## Project Overview
A **privacy-first** web application for visualizing and prioritizing tasks organized by themes, with multiple views for better task management and workflow tracking. All data is stored locally in encrypted files to ensure complete privacy.

## Pre-requisites
- Node version 20+

## Running
1. Clone the repository
2. Install dependencies:
  `npm install`
3. Run app: 
  `npm run dev`
4. Visit http://localhost:5173/ (NOT in Incognito/Private mode)

## Initial setup
When accessing the TODO app for the first time, you'll need to pick your authentication mode. If your computer has biometric authentication, I recommend setting that as your passkey (Windows Hello or Touch ID on macOS).

### Login without authentication setup
![1 - setup authentication](docs/images/1_setup_auth.png)

### Setup passkey
![2 - save passkey](docs/images/2_save_passkey.png)

### Scan biometric
![3 - scan biometric](docs/images/3_scan_biometric.png)

After scanning, you'll be taken to the app:

![4 - after authentication](docs/images/4_inside_app.png)

### Setup complete
After logging out (or after some time inactive), you'll see a different login page which now asking for your passkey (or password):

![5 - setup complete](docs/images/5_setup_complete.png)

## Full requirements
For a consolidated list of requirements implemented thus far, check the [Project Plan](./PROJECT_PLAN.MD).