# OpsFlow Mobile

A React Native companion app for the OpsFlow operations platform.

## Features
- Secure JWT sign-in (staff only; client-portal accounts are refused)
- Properties list, search, filter, and detail with maintenance requests
- Workflow approvals with role-based permissions and audit trails
- Admin-only reopen of rejected workflows (with required reason)
- Live comments and stage updates over WebSocket
- Push notifications via Expo + Firebase
- Inbox with unread badge

## Stack
Expo (SDK 58) · React Native · TypeScript · Expo Router · TanStack Query · Socket.IO · Expo Notifications

## Running locally
npm install && npx expo start --dev-client

## Tests
npm test          # 19 tests
npm run typecheck # clean

## Backend
https://github.com/Abdulgeni/opsflow-test
