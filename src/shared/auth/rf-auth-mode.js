/* STRICT SIGN-IN: false = the original sign-in. Change to true to bring back the strict rules (strong passwords, lockout, approvals, idle sign-out). */
window.RF_STRICT_AUTH=false;
//#if portal
window.RF_LOCAL_AUTH=true;   /* sign-in is saved on this device; Supabase is not used */
//#endif
