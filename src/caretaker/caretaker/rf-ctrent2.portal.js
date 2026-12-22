/* rent amounts stay visible while the caretaker collects rent */
(function(){ var o=window.rfCtRent; window.rfCtRent=function(){ return (o?o():true)||(window.rfCtCan&&rfCtCan('rent')&&session&&session.role==='caretaker'); }; })();
