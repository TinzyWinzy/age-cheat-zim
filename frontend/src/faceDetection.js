/**
 * Client-side face detection and embedding extraction.
 *
 * Uses face-api.js (TensorFlow.js) to detect faces and extract 128-dim
 * embeddings in the browser. The raw image never leaves the device —
 * only the embedding (and its HMAC commitment) is sent to the server.
 *
 * Models are loaded from /models/ and cached by the service worker.
 * This eliminates the server-side face service entirely.
 *
 * Privacy: the selfie is processed locally. No image data is transmitted.
 */

import * as faceapi from 'face-api.js';

const MODEL_URL = '/models';

let modelsLoaded = false;

export async function loadFaceModels() {
  if (modelsLoaded) return;
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  ]);
  modelsLoaded = true;
}

export async function detectFace(imageElement) {
  if (!modelsLoaded) {
    await loadFaceModels();
  }

  const detection = await faceapi
    .detectSingleFace(imageElement, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) {
    throw new Error('No face detected in the image');
  }

  // faceDescriptor is a Float32Array of 128 dimensions
  const embedding = Array.from(detection.descriptor);

  return {
    embedding,
    detection: {
      box: detection.detection.box,
      score: detection.detection.score,
    },
  };
}

export async function detectFaceFromFile(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = async () => {
      try {
        const result = await detectFace(img);
        URL.revokeObjectURL(img.src);
        resolve(result);
      } catch (err) {
        URL.revokeObjectURL(img.src);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(img.src);
      reject(new Error('Failed to load image'));
    };
    img.src = URL.createObjectURL(file);
  });
}

export function isModelsLoaded() {
  return modelsLoaded;
}