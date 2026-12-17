CREATE VIEW public.task_list_summaries
WITH (security_invoker = on) AS
SELECT
  task_lists.id,
  task_lists.owner_id,
  task_lists.name,
  task_lists.created_at,
  task_lists.updated_at,
  count(tasks.id)::integer AS task_count,
  count(tasks.id) FILTER (WHERE tasks.is_done = false)::integer AS open_count
FROM public.task_lists
LEFT JOIN public.tasks ON tasks.list_id = task_lists.id
GROUP BY task_lists.id, task_lists.owner_id, task_lists.name, task_lists.created_at, task_lists.updated_at;

GRANT SELECT ON public.task_list_summaries TO authenticated;
GRANT ALL ON public.task_list_summaries TO service_role;