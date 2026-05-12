# LUCT Reporting System

LUCT Reporting System is a role-based university reporting application built with Expo, React Native, Expo Router, Firebase Authentication, and Cloud Firestore. It supports students, lecturers, PRLs, and PLs through shared screens, reusable components, and real-time academic workflows.

## Project Overview

The system helps university stakeholders register, submit lecture reports, review monitoring data, and manage academic reporting across multiple classes.

- `student`: registers with faculty, course, year, and one or more classes; views reports linked to enrolled classes; submits lecturer ratings
- `lecturer`: submits lecture reports, tracks attendance-related reporting, and reviews student feedback
- `prl`: reviews faculty reports, adds PRL feedback, and monitors reporting activity
- `pl`: reviews approved reports, exports finalized data, and inspects aggregated lecturer ratings

## Features

- Role-based authentication and routing
- Student registration with multi-class enrollment support
- Lecture report workflow from submission to approval and finalization
- Attendance and monitoring dashboards
- Student lecturer-rating workflow
- Real-time Firestore updates for reports, classes, enrollments, and ratings
- Backward compatibility for `classID`, `classId`, `courseID`, and `courseId`

## Technologies Used

- Expo
- React Native
- Expo Router
- Firebase Authentication
- Cloud Firestore
- Context API
- Express
- Firebase Admin SDK

## Architecture Summary

- `mobile/app/*`: Expo Router route entry points and role layouts
- `mobile/src/screens/shared/*`: shared feature screens used across roles
- `mobile/src/screens/{student,lecturer,prl,pl}/*`: role-specific wrappers and specializations
- `mobile/src/components/*`: reusable UI for layout, reports, ratings, and loading states
- `mobile/src/services/*`: Firestore query/update helpers and Firebase configuration
- `mobile/src/context/AuthContext.js`: auth state, profile hydration, and registration workflow
- `backend/src/*`: backend skeleton routes, Firebase Admin bootstrapping, and token middleware

## Firestore Collections

Primary collections used by the current app:

- `users`
- `authorizedUsers`
- `faculties`
- `courses`
- `classes`
- `studentEnrollments`
- `reports`
- `ratings`

## Setup Instructions

### Mobile

```bash
cd mobile
npm install
npx expo start
```

### Backend

```bash
cd backend
npm install
node index.js
```

## Firebase Setup

### Mobile

- Review [`mobile/src/services/firebase.js`](/abs/c:/Users/SMART%20GADGETS%20LS/Documents/luct-reporting/mobile/src/services/firebase.js) and update the Firebase web config if you are using a different Firebase project.
- Keep the exported `app`, `auth`, and `db` contract unchanged if you later move config values into environment variables.

### Backend

- Create `backend/serviceAccount.json` locally for Firebase Admin.
- Add backend-only environment variables to `backend/.env` when needed.
- `.env` files and service account JSON files are already ignored by Git.

## Folder Structure

```text
luct-reporting/
  backend/
    src/
      firebaseAdmin.js
      middleware/
      routes/
  mobile/
    app/
    assets/
    src/
      components/
      context/
      navigation/
      screens/
      services/
      styles/
      utils/
```

## Screenshots

- `screenshots/login.png` - placeholder
- `screenshots/student-dashboard.png` - placeholder
- `screenshots/report-workflow.png` - placeholder
- `screenshots/monitoring-dashboard.png` - placeholder

## Authors

- `Student Name Here`
- `Student Name Here`
- `Student Name Here`

## Notes for Review

- Hybrid navigation is intentional: Expo Router route files in `mobile/app/*` work alongside shared navigators in `mobile/src/navigation/*`.
- `studentEnrollments` is the canonical enrollment relationship, while legacy `users.classID` and `users.classIDs` remain supported for compatibility.
- Backend `auth` and `courses` routes are lightweight scaffolding in the current submission and are kept for future expansion.
