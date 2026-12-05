const TRANSLATIONS_HI = {
  // Common Actions & UI
  'Export Excel': 'एक्सेल डाउनलोड',
  'Print': 'प्रिंट करें',
  'Save': 'सेव करें',
  'Cancel': 'रद्द करें',
  'Delete': 'हटाएं',
  'Edit': 'संपादित करें',
  'Approve': 'स्वीकृत करें',
  'Reject': 'अस्वीकार करें',
  'Search': 'खोजें',
  'Back': 'वापस जाएं',
  'Add': 'जोड़ें',
  'Status': 'स्थिति',
  'Actions': 'कार्रवाई',

  // Dashboard
  'Overview': 'डैशबोर्ड अवलोकन',
  'SaaS Overview': 'प्लेटफ़ॉर्म अवलोकन',
  'Enrolled Students': 'पंजीकृत छात्र',
  'Attendance Rate': 'उपस्थिति दर',
  'Fee Collection': 'शुल्क संग्रह',
  'Staff & Pending Actions': 'स्टाफ व लंबित कार्य',
  'Academic Toppers Showcase': 'शीर्ष मेधावी छात्र',
  'Recent Notices': 'हालिया सूचनाएं',
  'Upcoming Events': 'आगामी कार्यक्रम',

  // Module Headers
  'Student Admissions & Directory': 'छात्र प्रवेश एवं निर्देशिका',
  'Daily Attendance & WhatsApp Alerts': 'दैनिक उपस्थिति व व्हाट्सएप अलर्ट',
  'Student & Staff Leave Management': 'छात्र व स्टाफ अवकाश प्रबंधन',
  'Weekly Class Timetable': 'साप्ताहिक कक्षा समय-सारिणी',
  'Examinations & Multi-Exam Marks': 'परीक्षा व बहु-परीक्षा अंक',
  'Fees, Invoices & Expense Ledger': 'शुल्क, चालान व व्यय खाता',
  'Staff Attendance & Payroll': 'स्टाफ उपस्थिति व वेतन',
  'Library Management & Book Issue Register': 'पुस्तकालय व पुस्तक निर्गम पंजिका',
  'Fleet Tracking, Driver Duty & Bus Passes': 'बस ट्रैकिंग, ड्राइवर ड्यूटी व पास',
  'Sports & Activity Clubs': 'खेल व गतिविधि क्लब',
  'Front Desk, Visitors, Pickups & Courier': 'फ्रंट डेस्क, आगंतुक, पिकअप व कूरियर',
  'Laboratory Inventory, Bookings & Safety': 'प्रयोगशाला स्टॉक, बुकिंग व सुरक्षा',
  'Campus Connect, Ratings & Discipline': 'परिसर संवाद, रेटिंग व अनुशासन',
  'Activity Audit Log & 15-Day Recycle Bin': 'गतिविधि लॉग व 15-दिवसीय रीसायकल बिन',
};

export function t(language, enText, customHi) {
  if (language !== 'hi') return enText;
  if (customHi) return customHi;
  return TRANSLATIONS_HI[enText] || enText;
}
