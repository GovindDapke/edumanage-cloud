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
