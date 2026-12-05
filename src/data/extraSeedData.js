export const INITIAL_EXAM_SCHEDULES = [
  { id: 'ES-1', tenant_id: 'TENANT_ABC', exam_type: 'MID_TERM', exam_name: 'Mid-Term Assessment 2026', program_id: 'PRG-ABC-10', subject_id: 'SUB-ABC-MATH', exam_date: '2026-12-08', time_slot: '09:30 AM - 12:30 PM', room: 'Exam Hall A', max_marks: 100, passing_marks: 35, status_code: 'SCHEDULED' },
  { id: 'ES-2', tenant_id: 'TENANT_ABC', exam_type: 'MID_TERM', exam_name: 'Mid-Term Assessment 2026', program_id: 'PRG-ABC-10', subject_id: 'SUB-ABC-SCI', exam_date: '2026-12-10', time_slot: '09:30 AM - 12:30 PM', room: 'Exam Hall A', max_marks: 100, passing_marks: 35, status_code: 'SCHEDULED' },
  { id: 'ES-3', tenant_id: 'TENANT_ABC', exam_type: 'UNIT_TEST', exam_name: 'Unit Test 1', program_id: 'PRG-ABC-10', subject_id: 'SUB-ABC-ENG', exam_date: '2026-10-14', time_slot: '09:30 AM - 11:00 AM', room: 'Room 204', max_marks: 50, passing_marks: 18, status_code: 'PUBLISHED' },
  { id: 'ES-6', tenant_id: 'TENANT_ABC', exam_type: 'MONTHLY', exam_name: 'August Monthly Test 2026', program_id: 'PRG-ABC-10', subject_id: 'SUB-ABC-MATH', exam_date: '2026-08-22', time_slot: '09:00 AM - 10:00 AM', room: 'Room 204', max_marks: 25, passing_marks: 9, status_code: 'COMPLETED' },
  { id: 'ES-7', tenant_id: 'TENANT_ABC', exam_type: 'YEARLY', exam_name: 'Annual Final Exam 2026', program_id: 'PRG-ABC-10', subject_id: 'SUB-ABC-MATH', exam_date: '2027-03-10', time_slot: '09:30 AM - 12:30 PM', room: 'Main Hall', max_marks: 100, passing_marks: 35, status_code: 'SCHEDULED' },
  { id: 'ES-4', tenant_id: 'TENANT_XYZ', exam_type: 'SEMESTER', exam_name: 'Semester 3 University Exam', program_id: 'PRG-XYZ-BCA', subject_id: 'SUB-XYZ-PY', exam_date: '2026-12-12', time_slot: '10:00 AM - 01:00 PM', room: 'Main Block 102', max_marks: 100, passing_marks: 40, status_code: 'SCHEDULED' },
  { id: 'ES-5', tenant_id: 'TENANT_XYZ', exam_type: 'SEMESTER', exam_name: 'Semester 3 Internal Exam', program_id: 'PRG-XYZ-BCA', subject_id: 'SUB-XYZ-DBMS', exam_date: '2026-11-18', time_slot: '10:00 AM - 12:00 PM', room: 'CS Lab 1', max_marks: 100, passing_marks: 40, status_code: 'COMPLETED' },
];

export const INITIAL_LIBRARY_BOOKS = [
  { id: 'BK-1', tenant_id: 'TENANT_ABC', isbn: '978-81-7450-1', title: 'NCERT Mathematics Class 10', author: 'NCERT Board', category: 'Textbooks', total_copies: 45, available_copies: 38, shelf: 'Rack A-12' },
  { id: 'BK-2', tenant_id: 'TENANT_ABC', isbn: '978-01-4342-2', title: 'Wings of Fire', author: 'Dr. A.P.J. Abdul Kalam', category: 'Biography', total_copies: 15, available_copies: 11, shelf: 'Rack B-04' },
  { id: 'BK-3', tenant_id: 'TENANT_ABC', isbn: '978-81-2034-3', title: 'Concepts of Physics Vol 1', author: 'H.C. Verma', category: 'Science', total_copies: 25, available_copies: 20, shelf: 'Rack C-08' },
  { id: 'BK-4', tenant_id: 'TENANT_XYZ', isbn: '978-14-9205-4', title: 'Two Scoops of Django', author: 'Daniel Roy Greenfeld', category: 'Computer Science', total_copies: 20, available_copies: 16, shelf: 'CS-01' },
  { id: 'BK-5', tenant_id: 'TENANT_XYZ', isbn: '978-00-7352-5', title: 'Database System Concepts', author: 'Abraham Silberschatz', category: 'Computer Science', total_copies: 30, available_copies: 26, shelf: 'CS-04' },
];

export const INITIAL_LIBRARY_ISSUES = [
  { id: 'ISS-1', tenant_id: 'TENANT_ABC', book_id: 'BK-2', student_id: 'STU-ABC-01', issue_date: '2026-11-15', due_date: '2026-11-29', return_date: '', fine_amount: 0, status_code: 'ISSUED' },
  { id: 'ISS-2', tenant_id: 'TENANT_ABC', book_id: 'BK-3', student_id: 'STU-ABC-03', issue_date: '2026-11-01', due_date: '2026-11-15', return_date: '', fine_amount: 60, status_code: 'OVERDUE' },
  { id: 'ISS-3', tenant_id: 'TENANT_ABC', book_id: 'BK-1', student_id: 'STU-ABC-02', issue_date: '2026-11-05', due_date: '2026-11-19', return_date: '2026-11-18', fine_amount: 0, status_code: 'RETURNED' },
  { id: 'ISS-4', tenant_id: 'TENANT_XYZ', book_id: 'BK-4', student_id: 'STU-XYZ-01', issue_date: '2026-11-20', due_date: '2026-12-04', return_date: '', fine_amount: 0, status_code: 'ISSUED' },
];

export const INITIAL_BUS_ROUTES = [
  { id: 'BUS-1', tenant_id: 'TENANT_ABC', route_code: 'RT-01', route_name: 'Kothrud — Deccan — ABC Campus', bus_number: 'MH-12-PQ-4421', driver_name: 'Suresh Jadhav', driver_phone: '+91 98220 55101', replacement_driver: '', stops: 'Vanaz, Paud Rd, Nal Stop, Deccan', capacity: 42, monthly_fee: 1800, is_active: true, driver_on_duty: true, trip_status: 'EN_ROUTE', current_speed_kmh: 46, current_location: 'Near Nal Stop Signal' },
  { id: 'BUS-2', tenant_id: 'TENANT_ABC', route_code: 'RT-02', route_name: 'Viman Nagar — Koregaon Park — ABC Campus', bus_number: 'MH-12-PQ-4422', driver_name: 'Raju Shinde', driver_phone: '+91 98220 55102', replacement_driver: '', stops: 'Phoenix Mall, Kalyani Nagar, KP', capacity: 40, monthly_fee: 2100, is_active: true, driver_on_duty: true, trip_status: 'OVERSPEED_ALERT', current_speed_kmh: 84, current_location: 'Kalyani Nagar Bridge' },
  { id: 'BUS-3', tenant_id: 'TENANT_XYZ', route_code: 'COL-01', route_name: 'Whitefield — Marathahalli — XYZ College', bus_number: 'KA-01-EF-9012', driver_name: 'Mahesh Gowda', driver_phone: '+91 99001 77401', replacement_driver: '', stops: 'ITPL, Brookefield, Marathahalli', capacity: 50, monthly_fee: 2400, is_active: true, driver_on_duty: false, trip_status: 'PARKED', current_speed_kmh: 0, current_location: 'XYZ Campus Bay 2' },
];

export const INITIAL_BUS_ALLOCATIONS = [
  { id: 'BA-1', tenant_id: 'TENANT_ABC', student_id: 'STU-ABC-01', route_id: 'BUS-1', pickup_stop: 'Nal Stop', pickup_time: '07:40 AM', status_code: 'ACTIVE_PASS' },
  { id: 'BA-2', tenant_id: 'TENANT_ABC', student_id: 'STU-ABC-02', route_id: 'BUS-1', pickup_stop: 'Nal Stop', pickup_time: '07:40 AM', status_code: 'ACTIVE_PASS' },
  { id: 'BA-3', tenant_id: 'TENANT_ABC', student_id: 'STU-ABC-03', route_id: 'BUS-2', pickup_stop: 'Kalyani Nagar', pickup_time: '07:25 AM', status_code: 'PENDING' },
  { id: 'BA-4', tenant_id: 'TENANT_XYZ', student_id: 'STU-XYZ-01', route_id: 'COL-01' === 'COL-01' ? 'BUS-3' : 'BUS-3', pickup_stop: 'Marathahalli', pickup_time: '08:05 AM', status_code: 'ACTIVE_PASS' },
];

export const INITIAL_SPORTS_CLUBS = [
  { id: 'SP-1', tenant_id: 'TENANT_ABC', name: 'Under-16 Cricket Academy', category: 'Outdoor Sport', coach_name: 'Coach Vikram Pawar', schedule: 'Mon / Wed / Fri • 4:00 PM', venue: 'Main Cricket Ground', max_seats: 25, is_active: true },
  { id: 'SP-2', tenant_id: 'TENANT_ABC', name: 'Basketball & Athletics Squad', category: 'Court Sport', coach_name: 'Coach Neha Salvi', schedule: 'Tue / Thu • 4:15 PM', venue: 'Basketball Court', max_seats: 20, is_active: true },
  { id: 'SP-3', tenant_id: 'TENANT_ABC', name: 'Chess & Robotics Club', category: 'Indoor / STEM', coach_name: 'Prof. Rajesh Kulkarni', schedule: 'Sat • 10:00 AM', venue: 'Activity Hall', max_seats: 30, is_active: true },
  { id: 'SP-4', tenant_id: 'TENANT_XYZ', name: 'Inter-College Football Team', category: 'Outdoor Sport', coach_name: 'Coach Arjun Menon', schedule: 'Mon - Fri • 4:30 PM', venue: 'College Turf', max_seats: 22, is_active: true },
];

export const INITIAL_SPORTS_PARTICIPATIONS = [
  { id: 'SPP-1', tenant_id: 'TENANT_ABC', sport_id: 'SP-1', student_id: 'STU-ABC-01', role_position: 'Opening Batsman', achievement: 'District Level Gold Medal', status_code: 'CAPTAIN' },
  { id: 'SPP-2', tenant_id: 'TENANT_ABC', sport_id: 'SP-2', student_id: 'STU-ABC-02', role_position: '100m Sprint & Relay', achievement: 'Zonal Silver Medal', status_code: 'WINNER' },
  { id: 'SPP-3', tenant_id: 'TENANT_ABC', sport_id: 'SP-3', student_id: 'STU-ABC-05', role_position: 'Board 1 Player', achievement: 'Participated in State Open', status_code: 'ACTIVE_MEMBER' },
  { id: 'SPP-4', tenant_id: 'TENANT_XYZ', sport_id: 'SP-4', student_id: 'STU-XYZ-02', role_position: 'Midfielder', achievement: 'VTU Semifinalist', status_code: 'ACTIVE_MEMBER' },
];


export const INITIAL_HOMEWORK = [
  {
    id: 'HW-1',
    tenant_id: 'TENANT_ABC',
    program_id: 'PRG-ABC-10',
    division_id: 'DIV-ABC-10A',
    subject_id: 'SUB-ABC-MATH',
    title: 'Quadratic Equations Practice Set 4.2',
    description: 'Solve Exercise 4.2 questions 1 to 10 neatly in your notebook and show factorisation steps.',
    assigned_date: '2026-11-28',
    due_date: '2026-12-05',
    max_marks: 20,
    assigned_by: 'Prof. Rajesh Kulkarni',
    status_code: 'ACTIVE',
  },
  {
    id: 'HW-2',
    tenant_id: 'TENANT_ABC',
    program_id: 'PRG-ABC-10',
    division_id: 'DIV-ABC-10A',
    subject_id: 'SUB-ABC-SCI',
    title: 'Chemical Reactions & Balanced Equations Lab Sheet',
    description: 'Write 8 balanced chemical equations with observations from Friday science lab.',
    assigned_date: '2026-11-29',
    due_date: '2026-12-06',
    max_marks: 15,
    assigned_by: 'Sneha Joshi',
    status_code: 'ACTIVE',
  },
  {
    id: 'HW-3',
    tenant_id: 'TENANT_XYZ',
    program_id: 'PRG-XYZ-BCA',
    division_id: 'DIV-XYZ-BCA3',
    subject_id: 'SUB-XYZ-PY',
    title: 'Django REST API Pagination Mini-Assignment',
    description: 'Build a sample Student viewset with filter and export endpoint and upload Git link or note.',
    assigned_date: '2026-11-27',
    due_date: '2026-12-07',
    max_marks: 25,
    assigned_by: 'Meera Nair',
    status_code: 'ACTIVE',
  },
];

export const INITIAL_HOMEWORK_SUBMISSIONS = [
  {
    id: 'HWS-1',
    tenant_id: 'TENANT_ABC',
    homework_id: 'HW-1',
    student_id: 'STU-ABC-01',
    submitted_date: '2026-11-30',
    submission_note: 'Completed all 10 problems in notebook; PDF uploaded.',
    attachment_name: 'aarav_quadratic_ex4_2.pdf',
    marks_awarded: 19,
    remarks: 'Excellent step-by-step work',
    status: 'GRADED',
  },
  {
    id: 'HWS-2',
    tenant_id: 'TENANT_ABC',
    homework_id: 'HW-1',
    student_id: 'STU-ABC-02',
    submitted_date: '2026-11-30',
    submission_note: 'Submitted class notebook to Prof. Kulkarni.',
    attachment_name: 'ananya_math_hw1.pdf',
    marks_awarded: null,
    remarks: '',
    status: 'SUBMITTED',
  },
];

export const INITIAL_STAFF_ATTENDANCE = [
  { id: 'SA-1', tenant_id: 'TENANT_ABC', user_id: 'USR-ABC-ADM', date: '2026-12-01', status: 'PRESENT', check_in: '08:15 AM', remarks: 'Morning assembly & admin' },
  { id: 'SA-2', tenant_id: 'TENANT_ABC', user_id: 'USR-ABC-TCH1', date: '2026-12-01', status: 'PRESENT', check_in: '08:25 AM', remarks: 'Class 10A Roll Call' },
  { id: 'SA-3', tenant_id: 'TENANT_ABC', user_id: 'USR-ABC-TCH2', date: '2026-12-01', status: 'HALF_DAY', check_in: '11:30 AM', remarks: 'Medical appointment morning' },
  { id: 'SA-4', tenant_id: 'TENANT_XYZ', user_id: 'USR-XYZ-ADM', date: '2026-12-01', status: 'PRESENT', check_in: '08:45 AM', remarks: 'Registrar Office' },
  { id: 'SA-5', tenant_id: 'TENANT_XYZ', user_id: 'USR-XYZ-TCH1', date: '2026-12-01', status: 'PRESENT', check_in: '08:50 AM', remarks: 'CS Lab 1' },
];

export const INITIAL_PAYROLL = [
  {
    id: 'PAY-1',
    tenant_id: 'TENANT_ABC',
    slip_no: 'SAL-ABC-202611-01',
    user_id: 'USR-ABC-ADM',
    month: '2026-11',
    basic_salary: 58000,
    hra: 17400,
    allowances: 6600,
    deductions: 2000,
    net_salary: 80000,
    working_days: 26,
    present_days: 26,
    status: 'PAID',
    payment_date: '2026-11-30',
    payment_mode: 'Bank Transfer',
  },
  {
    id: 'PAY-2',
    tenant_id: 'TENANT_ABC',
    slip_no: 'SAL-ABC-202611-02',
    user_id: 'USR-ABC-TCH1',
    month: '2026-11',
    basic_salary: 38000,
    hra: 11400,
    allowances: 4600,
    deductions: 1500,
    net_salary: 52500,
    working_days: 26,
    present_days: 25,
    status: 'PAID',
    payment_date: '2026-11-30',
    payment_mode: 'Bank Transfer',
  },
  {
    id: 'PAY-3',
    tenant_id: 'TENANT_ABC',
    slip_no: 'SAL-ABC-202611-03',
    user_id: 'USR-ABC-TCH2',
    month: '2026-11',
    basic_salary: 34000,
    hra: 10200,
    allowances: 3800,
    deductions: 1200,
    net_salary: 46800,
    working_days: 26,
    present_days: 24,
    status: 'PENDING',
    payment_date: '',
    payment_mode: '-',
  },
  {
    id: 'PAY-4',
    tenant_id: 'TENANT_XYZ',
    slip_no: 'SAL-XYZ-202611-01',
    user_id: 'USR-XYZ-TCH1',
    month: '2026-11',
    basic_salary: 45000,
    hra: 13500,
    allowances: 5500,
    deductions: 2000,
    net_salary: 62000,
    working_days: 26,
    present_days: 26,
    status: 'PAID',
    payment_date: '2026-11-30',
    payment_mode: 'UPI Transfer',
  },
];

export const INITIAL_FEE_STRUCTURES = [
  { id: 'FS-1', tenant_id: 'TENANT_ABC', program_id: 'PRG-ABC-10', fee_head: 'Term 2 Tuition & Lab Fee', amount: 18500, due_day: '2026-12-10', frequency: 'Term' },
  { id: 'FS-2', tenant_id: 'TENANT_ABC', program_id: 'PRG-ABC-10', fee_head: 'Annual Examination & Sports Fee', amount: 4500, due_day: '2026-12-20', frequency: 'Annual' },
  { id: 'FS-3', tenant_id: 'TENANT_ABC', program_id: 'PRG-ABC-9', fee_head: 'Term 2 Tuition Fee', amount: 16500, due_day: '2026-12-10', frequency: 'Term' },
  { id: 'FS-4', tenant_id: 'TENANT_XYZ', program_id: 'PRG-XYZ-BCA', fee_head: 'Semester 3 Tuition & Computer Lab', amount: 32000, due_day: '2026-12-15', frequency: 'Semester' },
];


export const INITIAL_ADMISSION_INQUIRIES = [
  { id: 'INQ-1', tenant_id: 'TENANT_ABC', student_name: 'Nandini Verma', parent_name: 'Sanjay Verma', phone: '+91 98231 55120', email: 'sanjay.v@gmail.com', program_id: 'PRG-ABC-10', source: 'Receptionist Desk', entered_by: 'Priya Nair', inquiry_date: '2026-12-01', follow_up_date: '2026-12-06', notes: 'Parent visited campus; requested fee & bus details.', status: 'FOLLOW_UP' },
  { id: 'INQ-2', tenant_id: 'TENANT_ABC', student_name: 'Pranav Joshi', parent_name: 'Kiran Joshi', phone: '+91 98231 66410', email: 'kiran.joshi@gmail.com', program_id: 'PRG-ABC-1', source: 'Teacher Field Visit', entered_by: 'Prof. Rajesh Kulkarni', inquiry_date: '2026-12-02', follow_up_date: '2026-12-05', notes: 'Collected during community outreach drive.', status: 'NEW' },
  { id: 'INQ-3', tenant_id: 'TENANT_XYZ', student_name: 'Harshada Kulkarni', parent_name: 'Milind Kulkarni', phone: '+91 99004 22190', email: 'harshada.k@gmail.com', program_id: 'PRG-XYZ-BCA', source: 'Website Form', entered_by: 'Website Portal', inquiry_date: '2026-12-01', follow_up_date: '2026-12-07', notes: 'Asked about hostel & placement stats.', status: 'FOLLOW_UP' },
];

export const INITIAL_VISITORS = [
  { id: 'VIS-1', tenant_id: 'TENANT_ABC', pass_no: 'GP-ABC-101', visitor_name: 'Ramesh Sharma', phone: '+91 98230 99001', purpose: 'Fee Receipt Verification & PTM', meeting_with: 'Dr. Ananya Deshmukh', in_time: '10:15 AM', out_time: '10:55 AM', date: '2026-12-04', status: 'CHECKED_OUT' },
  { id: 'VIS-2', tenant_id: 'TENANT_ABC', pass_no: 'GP-ABC-102', visitor_name: 'Apex Science Suppliers', phone: '+91 98110 88212', purpose: 'Physics Lab Equipment Delivery', meeting_with: 'Rohan Kulkarni (Lab Assistant)', in_time: '11:30 AM', out_time: '', date: '2026-12-04', status: 'INSIDE' },
];

export const INITIAL_PICKUP_REQUESTS = [
  { id: 'PKP-1', tenant_id: 'TENANT_ABC', student_id: 'STU-ABC-01', parent_name: 'Ramesh Sharma', requested_by: 'Priya Nair (Receptionist)', active_teacher: 'Prof. Rajesh Kulkarni', reason: 'Dentist appointment at 1:30 PM', request_time: '12:40 PM', status: 'APPROVED', teacher_remark: 'Allowed after 4th period' },
  { id: 'PKP-2', tenant_id: 'TENANT_ABC', student_id: 'STU-ABC-03', parent_name: 'Suresh Patil', requested_by: 'Priya Nair (Receptionist)', active_teacher: 'Sneha Joshi', reason: 'Family travel early departure', request_time: '01:05 PM', status: 'PENDING', teacher_remark: '' },
];

export const INITIAL_COURIER_LOGS = [
  { id: 'CUR-1', tenant_id: 'TENANT_ABC', direction: 'OUTGOING', courier_company: 'BlueDart Express', tracking_no: 'BD-88201922', sender_or_receiver: 'CBSE Regional Office, Pune', items: 'Class 10 Registration Forms', date: '2026-12-02', amount: 420, delivery_status: 'DISPATCHED', shared_with_accounts: true },
  { id: 'CUR-2', tenant_id: 'TENANT_ABC', direction: 'INCOMING', courier_company: 'DTDC Courier', tracking_no: 'DT-55910293', sender_or_receiver: 'NCERT Textbook Distributors', items: '25 Maths Sample Papers', date: '2026-12-03', amount: 0, delivery_status: 'RECEIVED', shared_with_accounts: false },
];

export const INITIAL_APPOINTMENTS = [
  { id: 'APT-1', tenant_id: 'TENANT_ABC', parent_name: 'Ramesh Sharma', student_id: 'STU-ABC-01', meeting_with: 'Prof. Rajesh Kulkarni', date: '2026-12-07', time_slot: '03:00 PM - 03:20 PM', topic: 'Mid-Term Math Progress Review (PTM)', status: 'CONFIRMED' },
  { id: 'APT-2', tenant_id: 'TENANT_ABC', parent_name: 'Suresh Patil', student_id: 'STU-ABC-03', meeting_with: 'Dr. S. K. Sharma (Principal)', date: '2026-12-08', time_slot: '11:30 AM - 11:50 AM', topic: 'Attendance & Remedial Support', status: 'SCHEDULED' },
];

export const INITIAL_LAB_ITEMS = [
  { id: 'LAB-1', tenant_id: 'TENANT_ABC', item_code: 'PHY-OPT-01', name: 'Optical Microscope (400x)', lab_category: 'Physics', total_qty: 18, available_qty: 15, condition: 'GOOD', safety_notes: 'Clean lenses after practical' },
  { id: 'LAB-2', tenant_id: 'TENANT_ABC', item_code: 'CHM-BKR-05', name: 'Borosilicate Beaker Set (250ml)', lab_category: 'Chemistry', total_qty: 40, available_qty: 36, condition: 'GOOD', safety_notes: 'Wear safety goggles' },
  { id: 'LAB-3', tenant_id: 'TENANT_ABC', item_code: 'CS-RPI-10', name: 'Arduino & Robotics Kits', lab_category: 'Computer', total_qty: 12, available_qty: 9, condition: 'NEEDS_SERVICE', safety_notes: '2 kits require USB cable replacement' },
  { id: 'LAB-4', tenant_id: 'TENANT_XYZ', item_code: 'CS-SVR-01', name: 'Linux Lab Workstations', lab_category: 'Computer', total_qty: 45, available_qty: 44, condition: 'GOOD', safety_notes: 'UPS backup verified' },
];

export const INITIAL_LAB_ISSUES = [
  { id: 'LI-1', tenant_id: 'TENANT_ABC', item_id: 'LAB-1', issued_to: 'Sneha Joshi (Class 10-A)', qty: 3, issue_date: '2026-12-03', due_date: '2026-12-05', status: 'ISSUED' },
  { id: 'LI-2', tenant_id: 'TENANT_ABC', item_id: 'LAB-2', issued_to: 'Aarav Sharma (Roll 10A-01)', qty: 2, issue_date: '2026-12-01', due_date: '2026-12-02', status: 'RETURNED' },
];

export const INITIAL_LAB_BOOKINGS = [
  { id: 'LB-1', tenant_id: 'TENANT_ABC', lab_name: 'Physics Lab', program_id: 'PRG-ABC-10', faculty_name: 'Sneha Joshi', date: '2026-12-05', time_slot: '10:30 AM - 12:00 PM', experiment: 'Refraction of Light using Prism', status: 'APPROVED' },
  { id: 'LB-2', tenant_id: 'TENANT_ABC', lab_name: 'Computer Lab', program_id: 'PRG-ABC-12', faculty_name: 'Prof. Rajesh Kulkarni', date: '2026-12-06', time_slot: '09:00 AM - 10:15 AM', experiment: 'Python File Handling Practical', status: 'PENDING' },
];

export const INITIAL_LAB_MAINTENANCE = [
  { id: 'LM-1', tenant_id: 'TENANT_ABC', item_id: 'LAB-3', check_type: 'Safety & Servicing', date: '2026-11-28', findings: 'Replaced power adapter on Robotics Kit #4', compliance_status: 'VERIFIED' },
];

export const INITIAL_EXPENSES = [
  { id: 'EXP-1', tenant_id: 'TENANT_ABC', voucher_no: 'VCH-ABC-301', title: 'School Bus Diesel Refill (RT-01 & RT-02)', category: 'Transport Fuel', vendor: 'HPCL Fuel Station', amount: 18400, date: '2026-12-01', submitted_by: 'Nikhil Patwardhan (Accountant)', reimbursement: false, bill_ref: 'HPCL-9021.pdf', status: 'APPROVED' },
  { id: 'EXP-2', tenant_id: 'TENANT_ABC', voucher_no: 'VCH-ABC-302', title: 'Science Exhibition Chart Papers & Models', category: 'Teacher Reimbursement', vendor: 'Stationery Mart', amount: 2450, date: '2026-12-02', submitted_by: 'Sneha Joshi (Faculty)', reimbursement: true, bill_ref: 'stationery_bill.jpg', status: 'PENDING' },
  { id: 'EXP-3', tenant_id: 'TENANT_XYZ', voucher_no: 'VCH-XYZ-101', title: 'Campus Fiber Internet Monthly Plan', category: 'Utilities', vendor: 'ACT Fibernet', amount: 6500, date: '2026-12-01', submitted_by: 'Prof. Arvind Rao', reimbursement: false, bill_ref: 'ACT-DEC.pdf', status: 'APPROVED' },
];

export const INITIAL_COMPLAINTS = [
  { id: 'CMP-1', tenant_id: 'TENANT_ABC', submitted_by: 'Ramesh Sharma (Parent)', role: 'PARENT', target: 'Transport Desk', subject: 'RT-01 Bus arrived 10 mins late at Nal Stop', description: 'Please notify via WhatsApp whenever traffic delays pickup.', date: '2026-12-02', reply: 'Acknowledged. Live delay alert enabled.', status: 'RESOLVED' },
  { id: 'CMP-2', tenant_id: 'TENANT_ABC', submitted_by: 'Aarav Sharma (Student)', role: 'STUDENT', target: 'Principal', subject: 'Request extra Math revision class before Mid-Term', description: 'Class 10-A students would benefit from a Saturday revision session.', date: '2026-12-03', reply: '', status: 'OPEN' },
];

export const INITIAL_DISCIPLINE = [
  { id: 'DSC-1', tenant_id: 'TENANT_ABC', student_id: 'STU-ABC-03', incident_type: 'WARNING', title: 'Late Submission & Uniform Notice', remarks: 'Issued verbal counseling; parent informed.', date: '2026-11-29', recorded_by: 'Prof. Rajesh Kulkarni', status: 'ACTIVE' },
];

export const INITIAL_TEACHER_RATINGS = [
  { id: 'RTG-1', tenant_id: 'TENANT_ABC', teacher_id: 'USR-ABC-TCH1', rater_id: 'STU-ABC-01', rater_name: 'Aarav Sharma (Student)', stars: 5, comment: 'Explains algebra problems clearly with real examples.', date: '2026-11-28' },
  { id: 'RTG-2', tenant_id: 'TENANT_ABC', teacher_id: 'USR-ABC-TCH1', rater_id: 'USR-ABC-PAR1', rater_name: 'Ramesh Sharma (Parent)', stars: 5, comment: 'Very supportive during PTM.', date: '2026-11-30' },
  { id: 'RTG-3', tenant_id: 'TENANT_ABC', teacher_id: 'USR-ABC-TCH2', rater_id: 'STU-ABC-01', rater_name: 'Aarav Sharma (Student)', stars: 4, comment: 'Great Physics practicals.', date: '2026-12-01' },
];

export const INITIAL_CHAT_GROUPS = [
  { id: 'GRP-1', tenant_id: 'TENANT_ABC', name: 'Class 10-A Parents & Teachers', created_by: 'Prof. Rajesh Kulkarni', members_summary: 'Class 10-A Parents, Students & Class Teacher', channel_type: 'GROUP' },
  { id: 'GRP-2', tenant_id: 'TENANT_ABC', name: 'All Faculty & Principal Desk', created_by: 'Dr. S. K. Sharma', members_summary: 'All Teachers, Principal & Admin', channel_type: 'GROUP' },
];

export const INITIAL_CHAT_MESSAGES = [
  { id: 'MSG-1', tenant_id: 'TENANT_ABC', group_id: 'GRP-1', sender_name: 'Prof. Rajesh Kulkarni', sender_role: 'TEACHER', text: 'Reminder: Tomorrow is Science Practical Revision at 10:30 AM.', time: '09:15 AM' },
  { id: 'MSG-2', tenant_id: 'TENANT_ABC', group_id: 'GRP-1', sender_name: 'Ramesh Sharma', sender_role: 'PARENT', text: 'Thank you Sir, Aarav will bring his practical notebook.', time: '09:22 AM' },
  { id: 'MSG-3', tenant_id: 'TENANT_ABC', group_id: 'GRP-2', sender_name: 'Dr. S. K. Sharma', sender_role: 'PRINCIPAL', text: 'All subject teachers please submit Mid-Term marks by Friday 4 PM for verification.', time: '11:00 AM' },
];

export const INITIAL_EXTRA_CLASSES = [
  { id: 'EC-1', tenant_id: 'TENANT_ABC', program_id: 'PRG-ABC-10', subject_id: 'SUB-ABC-MATH', teacher_name: 'Prof. Rajesh Kulkarni', topic: 'Trigonometry Board Revision', date: '2026-12-06', start_time: '09:00 AM', end_time: '11:00 AM', room: 'Room 204' },
];

export const INITIAL_SYLLABUS_BOOKS = [
  { id: 'SYL-1', tenant_id: 'TENANT_ABC', program_id: 'PRG-ABC-10', subject_id: 'SUB-ABC-MATH', title: 'NCERT Mathematics Class 10 Full Book & Formula Sheet', total_pages: 210, file_name: 'NCERT_Math_10.pdf' },
  { id: 'SYL-2', tenant_id: 'TENANT_ABC', program_id: 'PRG-ABC-10', subject_id: 'SUB-ABC-SCI', title: 'Science Lab Manual & Question Bank', total_pages: 148, file_name: 'Science_10_Guide.pdf' },
  { id: 'SYL-3', tenant_id: 'TENANT_XYZ', program_id: 'PRG-XYZ-BCA', subject_id: 'SUB-XYZ-PY', title: 'Django & Python Architecture Notes', total_pages: 96, file_name: 'Django_Notes.pdf' },
];

export const INITIAL_ACTIVITY_LOGS = [
  { id: 'ACT-1', tenant_id: 'TENANT_ABC', user_name: 'Dr. Ananya Deshmukh', role: 'INSTITUTION_ADMIN', module: 'Fees', action: 'Created Bulk Invoices', details: 'Generated Term 2 Fee Invoices for Class 10', timestamp: '2026-12-01 10:12 AM' },
  { id: 'ACT-2', tenant_id: 'TENANT_ABC', user_name: 'Prof. Rajesh Kulkarni', role: 'TEACHER', module: 'Attendance', action: 'Marked Roll Call', details: 'Class 10 Section A attendance logged', timestamp: '2026-12-02 08:40 AM' },
  { id: 'ACT-3', tenant_id: 'TENANT_ABC', user_name: 'Dr. S. K. Sharma', role: 'PRINCIPAL', module: 'Examinations', action: 'Verified Marks', details: 'Approved August Monthly Test 2026 marks for Class 10', timestamp: '2026-12-03 03:15 PM' },
];

export const INITIAL_RECYCLE_BIN = [
  { id: 'BIN-1', tenant_id: 'TENANT_ABC', entity_type: 'Notice', label: 'Draft Diwali Notice (Old)', deleted_by: 'Dr. Ananya Deshmukh', deleted_at: '2026-11-28', expires_in_days: 15, payload: { id: 'NTC-OLD-1', tenant_id: 'TENANT_ABC', title: 'Draft Diwali Notice (Old)', target_role: 'ALL', channel: 'In-App', message: 'School holiday schedule notice.', date: '2026-11-10', posted_by: 'Dr. Ananya Deshmukh' } },
];

export const INITIAL_SUBSTITUTIONS = [
  { id: 'SUBS-1', tenant_id: 'TENANT_ABC', date: '2026-12-05', time_slot: '09:30 - 10:20', program_id: 'PRG-ABC-10', division_id: 'DIV-ABC-10A', absent_teacher: 'Sneha Joshi', substitute_teacher: 'Prof. Rajesh Kulkarni', subject_name: 'Science Revision', reason: 'Faculty Medical Leave' },
];

export const INITIAL_QUESTION_PAPERS = [
  { id: 'QP-1', tenant_id: 'TENANT_ABC', exam_name: 'Mid-Term Exam 2026', program_id: 'PRG-ABC-10', subject_id: 'SUB-ABC-MATH', file_name: 'Math_Class10_SetA.pdf', uploaded_by: 'Manish Tiwari (Examiner)', uploaded_at: '2026-11-20', instructions: 'Calculators not allowed; 3 hours duration.', format_verified: true },
  { id: 'QP-2', tenant_id: 'TENANT_ABC', exam_name: 'Final Term 2026', program_id: 'PRG-ABC-10', subject_id: 'SUB-ABC-SCI', file_name: 'Science_Class10_Draft.pdf', uploaded_by: 'Sneha Joshi', uploaded_at: '2026-12-02', instructions: 'Section A Objective + Section B Theory.', format_verified: false },
];

export const INITIAL_EXAM_DUTIES = [
  { id: 'ED-1', tenant_id: 'TENANT_ABC', exam_name: 'Final Term Examination 2026', exam_date: '2026-12-15', time_slot: '09:30 AM - 12:30 PM', room: 'Exam Hall A', roll_range: '10A-01 to 10A-30', invigilator: 'Prof. Rajesh Kulkarni', status: 'ASSIGNED' },
  { id: 'ED-2', tenant_id: 'TENANT_ABC', exam_name: 'Final Term Examination 2026', exam_date: '2026-12-16', time_slot: '09:30 AM - 12:30 PM', room: 'Exam Hall B', roll_range: '12A-01 to 12A-25', invigilator: 'Sneha Joshi', status: 'ASSIGNED' },
];

export const INITIAL_MALPRACTICE_LOGS = [
  { id: 'MAL-1', tenant_id: 'TENANT_ABC', student_id: 'STU-ABC-03', exam_name: 'Mid-Term Exam 2026', date: '2026-10-14', room: 'Hall A', reported_by: 'Manish Tiwari (Examiner)', description: 'Written formula chit found during Physics paper', action_taken: 'Paper flagged for Principal review', status: 'RESOLVED' },
];

export const INITIAL_CALL_LOGS = [
  { id: 'CALL-1', tenant_id: 'TENANT_ABC', caller_name: 'Vikram Nair (Prospective Parent)', phone: '+91 98221 55410', direction: 'INCOMING', department: 'Admission Desk', summary: 'Asked about Class 6 CBSE fee structure and bus availability on Hinjewadi route.', transferred_to: 'Dr. Ananya Deshmukh (Admin)', date: '2026-12-04 10:40 AM', status: 'FOLLOW_UP' },
  { id: 'CALL-2', tenant_id: 'TENANT_ABC', caller_name: 'Ramesh Sharma', phone: '+91 98230 99001', direction: 'INCOMING', department: 'Transport', summary: 'Confirmed Bus RT-01 morning stop timing update.', transferred_to: 'Suresh Jadhav (Bus Driver)', date: '2026-12-04 07:35 AM', status: 'CLOSED' },
];

export const INITIAL_CLASS_ACTIVITIES = [
  { id: 'ACTV-1', tenant_id: 'TENANT_ABC', program_id: 'PRG-ABC-10', division_id: 'DIV-ABC-10A', teacher_name: 'Sneha Joshi', title: 'Optics Prism Lab Demonstration', description: 'Students measured angle of deviation across crown glass prisms.', media_name: 'optics_lab_demo.jpg', media_type: 'IMAGE', media_size_mb: 0.7, date: '2026-12-03' },
  { id: 'ACTV-2', tenant_id: 'TENANT_ABC', program_id: 'PRG-ABC-10', division_id: 'DIV-ABC-10A', teacher_name: 'Prof. Rajesh Kulkarni', title: 'Quadratic Equations Quick Audio Recap', description: '5-minute revision voice summary for home practice.', media_name: 'algebra_recap.mp3', media_type: 'AUDIO', media_size_mb: 1.4, date: '2026-12-04' },
];

export const INITIAL_HISTORICAL_MARKS = [
  { id: 'HIST-1', tenant_id: 'TENANT_ABC', academic_year: '2025-26', prev_class: 'Class 9', student_id: 'STU-ABC-01', exam_name: 'Annual Final Exam 2025-26', total_obtained: 462, total_max: 500, percentage: 92.4, grade: 'A+', rank: 1, result: 'PROMOTED' },
  { id: 'HIST-2', tenant_id: 'TENANT_ABC', academic_year: '2025-26', prev_class: 'Class 9', student_id: 'STU-ABC-02', exam_name: 'Annual Final Exam 2025-26', total_obtained: 438, total_max: 500, percentage: 87.6, grade: 'A', rank: 2, result: 'PROMOTED' },
];
