# RentFlow payments relay (Vercel)

Safaricom does not reliably reach `workers.dev` addresses. This tiny project gives Safaricom a
Vercel address and passes the three payment callbacks on to the RentFlow Worker.

Deploy: Vercel -> Add New Project -> import this GitHub repo -> set **Root Directory** to
`vercel-forwarder` -> Framework "Other" -> Deploy. Then put the new project's address
(e.g. https://rentflow-pay.vercel.app) in RentFlow -> Settings -> Payments -> Developer access
-> Callback website, and press Save and then "Register Paybill with Safaricom".
