import { infoTransport } from "../../lib/mail";


import { promotemplate } from '../../templates/promotemplate';
import { INFO_DOWN } from "../../lib/mail";


// Import the nodemailer library
const nodemailer = require('nodemailer');

// Define your email configuration
const transporter = infoTransport({
    host: process.env.MAIL_SERVER_ZOHO,
    port: 465,
    secure: true,
    auth: {
      user: process.env.MAIL_USER_ZOHO,
      pass: process.env.MAIL_PASS_ZOHO,
    },
  });

// Define the function to send the email
const sendEmail = async ({ email,name,uid }) => {
  try {
    
    const htmlTemplate = promotemplate({name,uid})
    // Create the email message

    
    const mailOptions = {
      from: '"IPM Careers Admit Card Tool" <info@ipmcareer.in>',
      to: email,
      subject: `Hey ${name} !! Important Notice ! Your requested feature is now active.`,
      html: htmlTemplate,
    };

    // Send the email
    const info = await transporter.sendMail(mailOptions);

    console.log('Email sent: ', info.response);
    return { success: true, message: 'Email sent successfully' };
  } catch (error) {
    console.error('Error sending email: ', error);
    return { success: false, message: 'Error sending email' };
  }
};


export default async (req, res) => {
  // 19 Dec 2026: info@ mailbox down; mail goes via Gmail, and bulk student email from Gmail is not allowed.
  if (INFO_DOWN) return res.status(200).json({ ok: true, skipped: "bulk email paused while info@ipmcareer.com is down" });
 
  if (req.method === 'POST') {
    const data = req?.body?.record;
 const { name,email,uid } = data;
  
    if (!email||!name||!uid) {
        
      return res.status(400).json({ success: false, message: 'Mising required fields' });
    }

   
    const result = await sendEmail({  email,name,uid});

   
    if (result.success) {
      return res.status(200).json(result);
    } else {
      return res.status(500).json(result);
    }
  } else {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }
};
