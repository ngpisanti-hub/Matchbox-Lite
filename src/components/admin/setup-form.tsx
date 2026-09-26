import Link from "next/link";

import { saveSetupRecord } from "@/app/(protected)/admin/setup/actions";
import type { SetupModule, SetupOption } from "@/lib/admin/setup-config";
import type { SetupRecord } from "@/lib/admin/setup-data";

type SetupFormProps = {
  module: SetupModule;
  options: Record<"academic-years" | "grade-levels", SetupOption[]>;
  record?: SetupRecord;
};

function inputValue(record: SetupRecord | undefined, key: string) {
  const value = record?.[key];
  return value === null || value === undefined ? "" : String(value);
}

export function SetupForm({ module, options, record }: SetupFormProps) {
  return (
    <section className="setup-form-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{record ? "แก้ไขรายการ" : "เพิ่มรายการ"}</p>
          <h2>{record ? `แก้ไข${module.singular}` : `เพิ่ม${module.singular}`}</h2>
        </div>
        {record ? <Link className="text-link" href={`/admin/setup/${module.key}`}>ยกเลิก</Link> : null}
      </div>

      <form action={saveSetupRecord} className="setup-form">
        <input name="module" type="hidden" value={module.key} />
        {record ? <input name="id" type="hidden" value={record.id} /> : null}

        <div className="form-grid">
          {module.fields.map((field) => {
            const fieldOptions = field.optionSource ? options[field.optionSource] : field.options;
            const currentValue = inputValue(record, field.key);
            const isImmutable = Boolean(record && field.immutable);

            return (
              <label className="field" key={field.key}>
                <span>{field.label}{field.required ? " *" : ""}</span>
                {field.type === "select" ? (
                  <select defaultValue={currentValue || fieldOptions?.[0]?.value} name={field.key} required={field.required}>
                    {!field.required && !fieldOptions?.some((option) => option.value === "") ? <option value="">ไม่ระบุ</option> : null}
                    {fieldOptions?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                ) : (
                  <>
                    <input
                      defaultValue={currentValue}
                      disabled={isImmutable}
                      min={field.type === "number" ? 1 : undefined}
                      name={field.key}
                      placeholder={field.placeholder}
                      required={field.required}
                      type={field.type}
                    />
                    {isImmutable ? <input name={field.key} type="hidden" value={currentValue} /> : null}
                  </>
                )}
                {field.help ? <small>{field.help}</small> : null}
              </label>
            );
          })}
        </div>

        <div className="form-actions">
          <button className="button button-primary" type="submit">{record ? "บันทึกการแก้ไข" : "เพิ่มรายการ"}</button>
          {record ? <Link className="button button-secondary" href={`/admin/setup/${module.key}`}>ยกเลิก</Link> : null}
        </div>
      </form>
    </section>
  );
}
