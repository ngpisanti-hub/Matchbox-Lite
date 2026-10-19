# Tests

Automated tests for Matchbox Lite belong in this directory.


## Stage 5R

Run `node --experimental-strip-types --test tests/*.test.mjs` for Auth and score workbook/import tests. The 5R suite builds and reloads real XLSX files and tests server preview/confirmation without sending emails or modifying production student scores. Database checks are in `supabase/tests/database/stage_5r_gradebook_excel_test.sql`; every fixture run rolls back.
