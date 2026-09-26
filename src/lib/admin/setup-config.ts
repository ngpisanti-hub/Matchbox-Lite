export const setupModuleKeys = [
  "academic-years",
  "terms",
  "grade-levels",
  "sections",
  "subjects",
  "teachers",
  "students",
] as const;

export type SetupModuleKey = (typeof setupModuleKeys)[number];

export type SetupOption = {
  label: string;
  value: string;
};

export type SetupField = {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "checkbox";
  required?: boolean;
  placeholder?: string;
  help?: string;
  options?: SetupOption[];
  optionSource?: "academic-years" | "grade-levels";
  immutable?: boolean;
};

export type SetupModule = {
  key: SetupModuleKey;
  table:
    | "academic_years"
    | "terms"
    | "grade_levels"
    | "sections"
    | "subjects"
    | "teachers"
    | "students";
  title: string;
  singular: string;
  description: string;
  icon: string;
  searchPlaceholder: string;
  fields: SetupField[];
  columns: { key: string; label: string }[];
};

const lifecycleOptions = [
  { value: "PLANNED", label: "วางแผน" },
  { value: "ACTIVE", label: "ใช้งาน" },
  { value: "CLOSED", label: "ปิดแล้ว" },
];

const activeOptions = [
  { value: "true", label: "ใช้งาน" },
  { value: "false", label: "ไม่ใช้งาน" },
];

export const setupModules: Record<SetupModuleKey, SetupModule> = {
  "academic-years": {
    key: "academic-years",
    table: "academic_years",
    title: "ปีการศึกษา",
    singular: "ปีการศึกษา",
    description: "กำหนดช่วงปีการศึกษาและสถานะการใช้งาน",
    icon: "ปี",
    searchPlaceholder: "ค้นหาปีการศึกษา",
    columns: [
      { key: "name", label: "ปีการศึกษา" },
      { key: "date_range", label: "ช่วงวันที่" },
      { key: "status", label: "สถานะ" },
    ],
    fields: [
      { key: "name", label: "ชื่อปีการศึกษา", type: "text", required: true, placeholder: "เช่น 2569" },
      { key: "start_date", label: "วันเริ่มต้น", type: "date", required: true },
      { key: "end_date", label: "วันสิ้นสุด", type: "date", required: true },
      { key: "status", label: "สถานะ", type: "select", required: true, options: lifecycleOptions },
    ],
  },
  terms: {
    key: "terms",
    table: "terms",
    title: "ภาคเรียน",
    singular: "ภาคเรียน",
    description: "กำหนดภาคเรียนภายในปีการศึกษา",
    icon: "ภ",
    searchPlaceholder: "ค้นหาภาคเรียนหรือปีการศึกษา",
    columns: [
      { key: "academic_year", label: "ปีการศึกษา" },
      { key: "name", label: "ภาคเรียน" },
      { key: "date_range", label: "ช่วงวันที่" },
      { key: "status", label: "สถานะ" },
    ],
    fields: [
      { key: "academic_year_id", label: "ปีการศึกษา", type: "select", required: true, optionSource: "academic-years" },
      { key: "name", label: "ชื่อภาคเรียน", type: "text", required: true, placeholder: "เช่น ภาคเรียนที่ 1" },
      { key: "term_number", label: "ลำดับภาคเรียน", type: "number", required: true },
      { key: "start_date", label: "วันเริ่มต้น", type: "date", required: true },
      { key: "end_date", label: "วันสิ้นสุด", type: "date", required: true },
      { key: "status", label: "สถานะ", type: "select", required: true, options: lifecycleOptions },
    ],
  },
  "grade-levels": {
    key: "grade-levels",
    table: "grade_levels",
    title: "ระดับชั้น",
    singular: "ระดับชั้น",
    description: "จัดลำดับและตั้งชื่อระดับชั้นของโรงเรียน",
    icon: "ช",
    searchPlaceholder: "ค้นหารหัสหรือชื่อระดับชั้น",
    columns: [
      { key: "code", label: "รหัส" },
      { key: "name_th", label: "ชื่อระดับชั้น" },
      { key: "sort_order", label: "ลำดับ" },
      { key: "is_active", label: "สถานะ" },
    ],
    fields: [
      { key: "code", label: "รหัสระดับชั้น", type: "text", required: true, placeholder: "เช่น G7" },
      { key: "name_th", label: "ชื่อภาษาไทย", type: "text", required: true, placeholder: "เช่น มัธยมศึกษาปีที่ 1" },
      { key: "name_en", label: "ชื่อภาษาอังกฤษ", type: "text", placeholder: "Grade 7" },
      { key: "sort_order", label: "ลำดับแสดงผล", type: "number", required: true },
      { key: "is_active", label: "สถานะ", type: "select", required: true, options: activeOptions },
    ],
  },
  sections: {
    key: "sections",
    table: "sections",
    title: "ห้องเรียน",
    singular: "ห้องเรียน",
    description: "กำหนดห้องประจำชั้นภายใต้ระดับชั้น",
    icon: "ห",
    searchPlaceholder: "ค้นหารหัส ห้อง หรือระดับชั้น",
    columns: [
      { key: "academic_year", label: "ปีการศึกษา" },
      { key: "code", label: "รหัส" },
      { key: "name_th", label: "ชื่อห้อง" },
      { key: "grade_level", label: "ระดับชั้น" },
      { key: "is_active", label: "สถานะ" },
    ],
    fields: [
      { key: "academic_year_id", label: "ปีการศึกษา", type: "select", required: true, optionSource: "academic-years" },
      { key: "grade_level_id", label: "ระดับชั้น", type: "select", required: true, optionSource: "grade-levels" },
      { key: "code", label: "รหัสห้อง", type: "text", required: true, placeholder: "เช่น G7-1" },
      { key: "name_th", label: "ชื่อห้อง", type: "text", required: true, placeholder: "เช่น ม.1/1" },
      { key: "is_active", label: "สถานะ", type: "select", required: true, options: activeOptions },
    ],
  },
  subjects: {
    key: "subjects",
    table: "subjects",
    title: "รายวิชา",
    singular: "รายวิชา",
    description: "จัดการรหัสและชื่อรายวิชาที่ใช้ในสมุดคะแนน",
    icon: "ว",
    searchPlaceholder: "ค้นหารหัสหรือชื่อรายวิชา",
    columns: [
      { key: "subject_code", label: "รหัสวิชา" },
      { key: "name_th", label: "ชื่อรายวิชา" },
      { key: "name_en", label: "ชื่ออังกฤษ" },
      { key: "is_active", label: "สถานะ" },
    ],
    fields: [
      { key: "subject_code", label: "รหัสวิชา", type: "text", required: true, placeholder: "เช่น EN21101" },
      { key: "name_th", label: "ชื่อภาษาไทย", type: "text", required: true },
      { key: "name_en", label: "ชื่อภาษาอังกฤษ", type: "text" },
      { key: "is_active", label: "สถานะ", type: "select", required: true, options: activeOptions },
    ],
  },
  teachers: {
    key: "teachers",
    table: "teachers",
    title: "ครูผู้สอน",
    singular: "ครู",
    description: "เก็บข้อมูลครูแยกจากบัญชีเข้าสู่ระบบ",
    icon: "ค",
    searchPlaceholder: "ค้นหารหัสหรือชื่อครู",
    columns: [
      { key: "teacher_code", label: "รหัสครู" },
      { key: "full_name", label: "ชื่อ–สกุล" },
      { key: "display_name", label: "ชื่อแสดงผล" },
      { key: "account_status", label: "บัญชี" },
      { key: "is_active", label: "สถานะ" },
    ],
    fields: [
      { key: "teacher_code", label: "รหัสครู", type: "text", required: true },
      { key: "title_th", label: "คำนำหน้า", type: "text", placeholder: "นาย / นาง / นางสาว" },
      { key: "first_name_th", label: "ชื่อ", type: "text", required: true },
      { key: "last_name_th", label: "นามสกุล", type: "text", required: true },
      { key: "display_name", label: "ชื่อแสดงผล", type: "text", help: "ชื่อที่ใช้ในเมนูและรายการสอน" },
      { key: "is_active", label: "สถานะครู", type: "select", required: true, options: activeOptions },
    ],
  },
  students: {
    key: "students",
    table: "students",
    title: "นักเรียน",
    singular: "นักเรียน",
    description: "เก็บตัวตนนักเรียนถาวร โดยยังไม่ผูกห้องเรียน",
    icon: "น",
    searchPlaceholder: "ค้นหารหัส ชื่อ หรือนามสกุล",
    columns: [
      { key: "student_code", label: "รหัสนักเรียน" },
      { key: "full_name", label: "ชื่อ–สกุล" },
      { key: "nickname_th", label: "ชื่อเล่น" },
      { key: "gender", label: "เพศ" },
      { key: "status", label: "สถานะ" },
    ],
    fields: [
      { key: "student_code", label: "รหัสนักเรียนถาวร", type: "text", required: true, immutable: true, help: "แก้ไขไม่ได้หลังสร้างรายการ" },
      { key: "title_th", label: "คำนำหน้า", type: "text" },
      { key: "first_name_th", label: "ชื่อ", type: "text", required: true },
      { key: "last_name_th", label: "นามสกุล", type: "text", required: true },
      { key: "nickname_th", label: "ชื่อเล่น", type: "text" },
      { key: "gender", label: "เพศ", type: "select", options: [
        { value: "", label: "ไม่ระบุ" },
        { value: "MALE", label: "ชาย" },
        { value: "FEMALE", label: "หญิง" },
        { value: "OTHER", label: "อื่น ๆ" },
      ] },
      { key: "status", label: "สถานะ", type: "select", required: true, options: [
        { value: "ACTIVE", label: "กำลังศึกษา" },
        { value: "INACTIVE", label: "ไม่ใช้งาน" },
      ] },
    ],
  },
};

export function isSetupModuleKey(value: string): value is SetupModuleKey {
  return setupModuleKeys.includes(value as SetupModuleKey);
}

export const statusLabels: Record<string, string> = {
  PLANNED: "วางแผน",
  ACTIVE: "ใช้งาน",
  CLOSED: "ปิดแล้ว",
  INACTIVE: "ไม่ใช้งาน",
  true: "ใช้งาน",
  false: "ไม่ใช้งาน",
  MALE: "ชาย",
  FEMALE: "หญิง",
  OTHER: "อื่น ๆ",
  NO_ACCOUNT: "ยังไม่มีบัญชี",
  INVITED: "เชิญแล้ว",
  DISABLED: "ปิดบัญชี",
};
