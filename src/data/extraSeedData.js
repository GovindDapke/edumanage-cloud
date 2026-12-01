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
  { id: 'BUS-1', tenant_id: 'TENANT_ABC', route_code: 'RT-01', route_name: 'Kothrud — Deccan — ABC Campus', bus_number: 'MH-12-PQ-4421', driver_name: 'Suresh Jadhav', driver_phone: '+91 98220 55101', stops: 'Vanaz, Paud Rd, Nal Stop, Deccan', capacity: 42, monthly_fee: 1800, is_active: true },
  { id: 'BUS-2', tenant_id: 'TENANT_ABC', route_code: 'RT-02', route_name: 'Viman Nagar — Koregaon Park — ABC Campus', bus_number: 'MH-12-PQ-4422', driver_name: 'Raju Shinde', driver_phone: '+91 98220 55102', stops: 'Phoenix Mall, Kalyani Nagar, KP', capacity: 40, monthly_fee: 2100, is_active: true },
  { id: 'BUS-3', tenant_id: 'TENANT_XYZ', route_code: 'COL-01', route_name: 'Whitefield — Marathahalli — XYZ College', bus_number: 'KA-01-EF-9012', driver_name: 'Mahesh Gowda', driver_phone: '+91 99001 77401', stops: 'ITPL, Brookefield, Marathahalli', capacity: 50, monthly_fee: 2400, is_active: true },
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
