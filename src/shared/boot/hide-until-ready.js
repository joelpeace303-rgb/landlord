document.documentElement.classList.add("rf-pre");setTimeout(function(){var d=document.documentElement;d.classList.remove("rf-pre");d.classList.remove("rf-pre-go")},2500);
/* returning, signed-in visit: keep a loading screen up until the cloud data has loaded and the page has been drawn once with it,
   so the half-ready first draw (old layout, sample data) is never seen */
(function(){var d=document.documentElement;
window.rfBootDone=function(){var e=document.getElementById("rfBoot");if(!d.classList.contains("rf-boot-wait"))return;requestAnimationFrame(function(){requestAnimationFrame(function(){d.classList.remove("rf-boot-wait");if(e){e.style.opacity="0";setTimeout(function(){try{e.remove()}catch(x){}},360)}})})};
try{var s=JSON.parse(localStorage.getItem("rf_session")||"null");if(s&&s.cloud){d.classList.add("rf-boot-wait");var e=document.createElement("div");e.id="rfBoot";e.innerHTML="<i></i>";d.appendChild(e);setTimeout(function(){window.rfBootDone()},9000)}}catch(x){}})();
