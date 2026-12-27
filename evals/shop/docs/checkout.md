# Checkout

A checkout is one request. It prices the cart, asks the bank for the money, and only then saves the order, so there is never an unpaid order in the store.

Every request to the bank carries the order's id as its key. The bank ignores a second request with the same key, which is why asking again is safe.

The web server cuts a request off after ten seconds. A customer who sees that doesn't know whether they paid, so a checkout has to answer before then.
