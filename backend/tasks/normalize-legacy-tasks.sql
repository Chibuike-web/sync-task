-- Run in the timezone where the original calendar dates were entered.
UPDATE tasks
SET task_start_date = CASE
        WHEN task_start_date GLOB '????-??-??T*Z' THEN date(task_start_date, 'localtime')
        ELSE task_start_date
    END,
    task_due_date = CASE
        WHEN task_due_date GLOB '????-??-??T*Z' THEN date(task_due_date, 'localtime')
        ELSE task_due_date
    END,
    task_status = CASE task_status
        WHEN 'started' THEN 'in-progress'
        WHEN 'in progress' THEN 'in-progress'
        WHEN 'not started' THEN 'not-started'
        ELSE task_status
    END
WHERE task_start_date GLOB '????-??-??T*Z'
   OR task_due_date GLOB '????-??-??T*Z'
   OR task_status IN ('started', 'in progress', 'not started');
