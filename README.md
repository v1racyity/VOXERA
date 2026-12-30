# VOXERA AI

A mobile-first glassmorphism frontend for an AI voice studio.

## Included workspaces

- AI Cover
- Voice Changer
- Voice Library (demo profiles)
- My Models (backend placeholder)
- Audio History (backend placeholder)

## Run locally

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

## Architecture

This repository currently contains the frontend only. Real conversion must be performed by a separately deployed, authenticated backend connected to a GPU inference worker based on the selected PolGen-RVC/RVC implementation.

Before enabling generation, implement:
- authenticated upload and job APIs;
- private object storage for source and generated audio;
- a GPU worker with queueing, timeouts, resource limits and job status;
- user-owned voice model storage and access controls;
- deletion and retention controls for uploaded audio and model files;
- abuse reporting and consent checks for voice models.

The Generate action intentionally does not fabricate an output. It displays a backend connection notice until a real inference API is configured.

## Model and voice rights

Review the upstream PolGen-RVC repository license and all dependency licenses before deployment. Only publish or process voice models and recordings when you have the necessary rights and permission. Do not use the service to impersonate people without their consent.

## Deployment

The app is a standard Vite project. Configure the hosting provider to install dependencies with `npm install` and build with `npm run build`; publish the `dist` directory.