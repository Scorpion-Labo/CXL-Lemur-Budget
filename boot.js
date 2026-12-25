/* CXL Lemur Budget: outside libraries, each pinned by version and by content (the browser refuses a file whose content differs).
   The Excel library comes from SheetJS's own site; the Firebase libraries from jsDelivr, and only when the app runs against the real database. */
(function(){
/* anything the page's Content-Security-Policy refuses is noted here, so a blocked request can be found quickly */
document.addEventListener('securitypolicyviolation',function(e){(window.__csp=window.__csp||[]).push(e.violatedDirective+' '+e.blockedURI);if(window.console)console.warn('Blocked by the page policy: '+e.violatedDirective+' '+e.blockedURI)});
var lib=function(u,h){document.write('<script src="'+u+'" integrity="sha384-'+h+'" crossorigin="anonymous"><\/script>')};
lib('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js','EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT');
if(window.FIREBASE_CONFIG)[['app','+qAK62g9QN3/svEPVxD7iHwif8nebCQV1sf/iTpd2MAi6+M44jT/dtvLhVKmWuwg'],['auth','K+SxO5bp1Ly6lZn4IFTEJfX5qYj0HF1mKtpUWL7YolF8aUpkBaOIiYnzqd8CGtcT'],['firestore','1D+psA9+eBh0sZb1dZzMtrc8jF+cpBwReO4zJHZjsV8DapiJu8UfYWk9i47mMDeo']].forEach(function(x){lib('https://cdn.jsdelivr.net/npm/firebase@13.5.1/firebase-'+x[0]+'-compat.js',x[1])});
})();
