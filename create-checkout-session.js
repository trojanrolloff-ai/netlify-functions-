const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' }
  }

  try {
    const { amountCents, name, email, description, bookingMeta } = JSON.parse(event.body)

    if (!amountCents || amountCents < 100) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Invalid amount.' }) }
    }

    const YOUR_DOMAIN = process.env.URL || 'https://trojanroll-off.com'

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],

      line_items: [{
        price_data: {
          currency: 'usd',
          unit_amount: Math.round(amountCents),
          product_data: {
            name: 'Trojan Roll-Off — ' + (description || 'Dumpster Rental'),
            description: [
              bookingMeta?.date     ? 'Date: ' + bookingMeta.date     : '',
              bookingMeta?.location ? 'Location: ' + bookingMeta.location : '',
              bookingMeta?.zone     ? 'Zone: ' + bookingMeta.zone     : '',
            ].filter(Boolean).join(' · ') || undefined
          }
        },
        quantity: 1
      }],

      customer_email: email || undefined,

      metadata: {
        customer_name: name             || '',
        phone:         bookingMeta?.phone    || '',
        service:       bookingMeta?.service  || '',
        load_type:     bookingMeta?.load_type|| '',
        date:          bookingMeta?.date     || '',
        location:      bookingMeta?.location || '',
        zone:          bookingMeta?.zone     || '',
        loyalty:       bookingMeta?.loyalty  || '',
      },

      success_url: YOUR_DOMAIN + '/?payment=success',
      cancel_url:  YOUR_DOMAIN + '/?payment=cancelled',
    })

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: session.url })
    }

  } catch (err) {
    console.error('Stripe Checkout error:', err)
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Checkout setup failed.' })
    }
  }
}
