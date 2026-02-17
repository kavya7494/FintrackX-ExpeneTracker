const nodemailer = require('nodemailer');
const { email: emailConfig } = require('../config/constants');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: emailConfig.host,
    port: emailConfig.port,
    secure: emailConfig.port === 465,
    auth: {
      user: emailConfig.user,
      pass: emailConfig.pass,
    },
  });
};

const sendEmail = async ({ to, subject, html }) => {
  try {
    if (!emailConfig.user || !emailConfig.pass) {
      console.log('[Email Service] Email not configured. Skipping email to:', to);
      console.log('[Email Service] Subject:', subject);
      return { success: true, skipped: true };
    }

    const transporter = createTransporter();
    const mailOptions = {
      from: emailConfig.from,
      to,
      subject,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('[Email Service] Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('[Email Service] Failed to send email:', error.message);
    return { success: false, error: error.message };
  }
};

const sendPasswordResetEmail = async (email, resetToken, userName) => {
  const { client } = require('../config/constants');
  const resetUrl = `${client.url}/reset-password/${resetToken}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #0B1426; color: #E2E8F0; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .card { background: linear-gradient(135deg, #111827, #1F2937); border-radius: 16px; padding: 40px; border: 1px solid rgba(16, 185, 129, 0.2); }
        .logo { font-size: 28px; font-weight: 700; color: #10B981; margin-bottom: 24px; }
        .logo span { color: #06B6D4; }
        h1 { color: #F8FAFC; font-size: 22px; margin-bottom: 16px; }
        p { color: #94A3B8; line-height: 1.6; margin-bottom: 16px; }
        .btn { display: inline-block; background: linear-gradient(135deg, #10B981, #06B6D4); color: #ffffff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 20px 0; }
        .footer { text-align: center; color: #64748B; font-size: 12px; margin-top: 32px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="card">
          <div class="logo">FinTrack <span>X</span></div>
          <h1>Password Reset Request</h1>
          <p>Hi ${userName},</p>
          <p>We received a request to reset your password. Click the button below to set a new password:</p>
          <a href="${resetUrl}" class="btn">Reset Password</a>
          <p>This link will expire in 1 hour. If you didn't request this, please ignore this email.</p>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} FinTrack X. All rights reserved.</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({ to: email, subject: 'FinTrack X - Password Reset', html });
};

const sendBudgetAlertEmail = async (email, userName, category, spent, limit, percentage) => {
  const isExceeded = percentage >= 100;
  const statusColor = isExceeded ? '#EF4444' : '#F59E0B';
  const statusText = isExceeded ? 'Budget Exceeded!' : 'Budget Warning (80%)';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #0B1426; color: #E2E8F0; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .card { background: linear-gradient(135deg, #111827, #1F2937); border-radius: 16px; padding: 40px; border: 1px solid rgba(16, 185, 129, 0.2); }
        .logo { font-size: 28px; font-weight: 700; color: #10B981; margin-bottom: 24px; }
        .logo span { color: #06B6D4; }
        h1 { color: ${statusColor}; font-size: 22px; margin-bottom: 16px; }
        p { color: #94A3B8; line-height: 1.6; margin-bottom: 16px; }
        .stat { background: rgba(16, 185, 129, 0.1); border-radius: 12px; padding: 20px; margin: 16px 0; }
        .stat-label { color: #64748B; font-size: 14px; }
        .stat-value { color: #F8FAFC; font-size: 24px; font-weight: 700; }
        .progress { background: #1E293B; border-radius: 8px; height: 12px; overflow: hidden; margin: 12px 0; }
        .progress-fill { height: 100%; border-radius: 8px; background: linear-gradient(90deg, ${statusColor}, ${isExceeded ? '#DC2626' : '#F59E0B'}); }
        .footer { text-align: center; color: #64748B; font-size: 12px; margin-top: 32px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="card">
          <div class="logo">FinTrack <span>X</span></div>
          <h1>${statusText}</h1>
          <p>Hi ${userName},</p>
          <p>Your spending in <strong>${category}</strong> has reached <strong>${percentage.toFixed(0)}%</strong> of your monthly budget.</p>
          <div class="stat">
            <div class="stat-label">Spent / Budget</div>
            <div class="stat-value">₹${spent.toLocaleString()} / ₹${limit.toLocaleString()}</div>
            <div class="progress">
              <div class="progress-fill" style="width: ${Math.min(percentage, 100)}%"></div>
            </div>
          </div>
          <p>${isExceeded ? 'You have exceeded your budget. Consider reviewing your spending.' : 'You are approaching your budget limit. Consider slowing down spending in this category.'}</p>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} FinTrack X. All rights reserved.</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: email,
    subject: `FinTrack X - ${statusText}: ${category}`,
    html,
  });
};

const sendMonthlySummaryEmail = async (email, userName, summary) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #0B1426; color: #E2E8F0; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .card { background: linear-gradient(135deg, #111827, #1F2937); border-radius: 16px; padding: 40px; border: 1px solid rgba(16, 185, 129, 0.2); }
        .logo { font-size: 28px; font-weight: 700; color: #10B981; margin-bottom: 24px; }
        .logo span { color: #06B6D4; }
        h1 { color: #F8FAFC; font-size: 22px; margin-bottom: 16px; }
        p { color: #94A3B8; line-height: 1.6; margin-bottom: 16px; }
        .stats-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin: 24px 0; }
        .stat-box { background: rgba(16, 185, 129, 0.1); border-radius: 12px; padding: 16px; text-align: center; }
        .stat-label { color: #64748B; font-size: 12px; margin-bottom: 4px; }
        .stat-value { font-size: 20px; font-weight: 700; }
        .income { color: #10B981; }
        .expense { color: #EF4444; }
        .savings { color: #06B6D4; }
        .insight { background: rgba(6, 182, 212, 0.1); border-left: 3px solid #06B6D4; padding: 12px 16px; margin: 8px 0; border-radius: 0 8px 8px 0; color: #94A3B8; }
        .footer { text-align: center; color: #64748B; font-size: 12px; margin-top: 32px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="card">
          <div class="logo">FinTrack <span>X</span></div>
          <h1>Monthly Financial Summary</h1>
          <p>Hi ${userName}, here's your financial overview for this month:</p>
          <div class="stats-grid">
            <div class="stat-box">
              <div class="stat-label">Income</div>
              <div class="stat-value income">₹${summary.totalIncome.toLocaleString()}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Expense</div>
              <div class="stat-value expense">₹${summary.totalExpense.toLocaleString()}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Savings</div>
              <div class="stat-value savings">₹${summary.savings.toLocaleString()}</div>
            </div>
          </div>
          ${summary.insights.map((i) => `<div class="insight">${i}</div>`).join('')}
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} FinTrack X. All rights reserved.</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: email,
    subject: 'FinTrack X - Your Monthly Financial Summary',
    html,
  });
};

module.exports = {
  sendEmail,
  sendPasswordResetEmail,
  sendBudgetAlertEmail,
  sendMonthlySummaryEmail,
};
