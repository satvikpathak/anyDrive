const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string;

let isLoading = false;
let isLoaded = false;
const callbacks: (() => void)[] = [];

/**
 * Dynamically loads the Google Maps JavaScript API script once and notifies callers.
 */
export function loadGoogleMapsScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google && window.google.maps) {
      resolve();
      return;
    }

    if (isLoaded) {
      resolve();
      return;
    }

    callbacks.push(resolve);

    if (isLoading) return;
    isLoading = true;

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&libraries=places,geometry`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      isLoaded = true;
      isLoading = false;
      callbacks.forEach((cb) => cb());
      callbacks.length = 0;
    };

    script.onerror = (err) => {
      isLoading = false;
      reject(new Error(`Failed to load Google Maps API script: ${err}`));
    };

    document.head.appendChild(script);
  });
}
