'use strict'
/* ============================
   PWA SERVICES WORKER REGISTER
=============================*/

if ('serviceWorker' in navigator) {
    //REGISTER A SERVICE WORKER HOSTED AT THE ROOT OF THE 
    //SITE USING THE DEFAULT SCOPE
    // Try to register service worker, silently fail if file doesn't exist
    navigator.serviceWorker.register('service-worker.js')
        .then(function (registration) {
            console.log('Service worker registration succeeded:', registration);
        })
        .catch(function (error) {
            // Silently fail - service worker file doesn't exist or registration failed
            // No console log to avoid cluttering console with expected errors
        });
} else {
    console.log('Service workers are not supported.');
}