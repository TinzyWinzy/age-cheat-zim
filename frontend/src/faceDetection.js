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

  // The tiny detector at its default 416px input misses faces in small or
  // tightly cropped uploads. Retry at a larger input size with a lower
  // score threshold, then fall back to accepting the strongest face from
  // a full detect pass, before declaring that no face is present.
  const attempts = [
    new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 }),
    new faceapi.TinyFaceDetectorOptions({ inputSize: 608, scoreThreshold: 0.3 }),
  ];

  let detection = null;
  for (const options of attempts) {
    detection = await faceapi
      .detectSingleFace(imageElement, options)
      .withFaceLandmarks()
      .withFaceDescriptor();
    if (detection) break;
  }

  if (!detection) {
    const all = await faceapi
      .detectAllFaces(imageElement, attempts[1])
      .withFaceLandmarks()
      .withFaceDescriptors();
    if (all.length > 0) {
      detection = all.reduce((best, cur) => (cur.detection.score > best.detection.score ? cur : best));
    }
  }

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