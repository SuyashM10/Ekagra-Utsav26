/* EKAGRA UTSAV'26 - Vercel Web Analytics initialization */
(function() {
  'use strict';
  
  // Initialize the analytics queue
  window.va = window.va || function() {
    (window.vaq = window.vaq || []).push(arguments);
  };
  
  // Helper to detect development environment
  function isDevelopment() {
    return location.hostname === 'localhost' || 
           location.hostname === '127.0.0.1' ||
           location.hostname === '';
  }
  
  // Helper to get environment
  function getEnvironment() {
    if (isDevelopment()) return 'development';
    if (location.hostname.includes('vercel.app')) return 'production';
    return 'production';
  }
  
  // Helper to generate route for analytics
  function computeRoute(pathname, pathWithQuery) {
    // Use VERCEL_ANALYTICS_ID if available from deployment
    var analyticsId = '';
    if (typeof window !== 'undefined' && window.VERCEL_ANALYTICS_ID) {
      analyticsId = window.VERCEL_ANALYTICS_ID;
    }
    
    return analyticsId 
      ? '/_vercel/insights/script.js' 
      : '/_vercel/insights/script.js';
  }
  
  // Inject analytics script
  function injectScript() {
    if (isDevelopment()) {
      console.log('[Vercel Analytics] Development mode - analytics disabled');
      return;
    }
    
    try {
      var script = document.createElement('script');
      script.defer = true;
      script.src = '/_vercel/insights/script.js';
      
      script.onerror = function() {
        console.warn('[Vercel Analytics] Failed to load. Enable Web Analytics in your Vercel project dashboard.');
      };
      
      var firstScript = document.getElementsByTagName('script')[0];
      if (firstScript && firstScript.parentNode) {
        firstScript.parentNode.insertBefore(script, firstScript);
      } else {
        document.head.appendChild(script);
      }
    } catch (error) {
      console.error('[Vercel Analytics] Error injecting script:', error);
    }
  }
  
  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectScript);
  } else {
    injectScript();
  }
})();
