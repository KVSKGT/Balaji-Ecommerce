const nodemailer = require('nodemailer');
require('dotenv').config();

// 1. Create the "Transporter" (The mailman)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// 2. Create the specific function for Order Confirmations
const sendOrderConfirmation = async (userEmail, orderId, totalAmount) => {
  const mailOptions = {
    from: `"Sparkle & Shine Jewelry" <${process.env.EMAIL_USER}>`, // Customize your store name!
    to: userEmail,
    subject: 'Order Confirmed! 🎉 Thank you for your purchase.',
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
        <h2 style="color: #d4af37;">Your Order is Confirmed!</h2>
        <p>Thank you for shopping with us! We are getting your beautiful jewelry ready for shipment.</p>
        
        <div style="background-color: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Order ID:</strong> ${orderId}</p>
          <p><strong>Total Paid:</strong> ₹${totalAmount}</p>
          <p><strong>Status:</strong> <span style="color: green;">PAID</span></p>
        </div>

        <p>You can track your order status by logging into your account.</p>
        <br/>
        <p>Warm regards,<br/><strong>The Jewelry Shop Team</strong></p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ Order confirmation email sent to: ${userEmail}`);
  } catch (error) {
    console.error('❌ Error sending email:', error);
  }
};

module.exports = { sendOrderConfirmation };