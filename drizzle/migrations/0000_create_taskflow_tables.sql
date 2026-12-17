CREATE TABLE public.task_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT task_lists_name_length CHECK (char_length(btrim(name)) BETWEEN 1 AND 80)
);

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id uuid NOT NULL REFERENCES public.task_lists(id) ON DELETE CASCADE,
  title text NOT NULL,
  is_done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tasks_title_length CHECK (char_length(btrim(title)) BETWEEN 1 AND 200)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_lists TO authenticated;
GRANT ALL ON public.task_lists TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT ALL ON public.tasks TO service_role;

ALTER TABLE public.task_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

CREATE INDEX task_lists_owner_created_idx ON public.task_lists (owner_id, created_at DESC);
CREATE INDEX tasks_list_created_idx ON public.tasks (list_id, created_at ASC, id ASC);

CREATE POLICY "Users can read their own lists"
ON public.task_lists FOR SELECT TO authenticated
USING (owner_id = (select auth.uid()));

CREATE POLICY "Users can create their own lists"
ON public.task_lists FOR INSERT TO authenticated
WITH CHECK (owner_id = (select auth.uid()));

CREATE POLICY "Users can update their own lists"
ON public.task_lists FOR UPDATE TO authenticated
USING (owner_id = (select auth.uid()))
WITH CHECK (owner_id = (select auth.uid()));

CREATE POLICY "Users can delete their own lists"
ON public.task_lists FOR DELETE TO authenticated
USING (owner_id = (select auth.uid()));

CREATE POLICY "Users can read tasks in their own lists"
ON public.tasks FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.task_lists
  WHERE task_lists.id = tasks.list_id
  AND task_lists.owner_id = (select auth.uid())
));

CREATE POLICY "Users can create tasks in their own lists"
ON public.tasks FOR INSERT TO authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM public.task_lists
  WHERE task_lists.id = tasks.list_id
  AND task_lists.owner_id = (select auth.uid())
));

CREATE POLICY "Users can update tasks in their own lists"
ON public.tasks FOR UPDATE TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.task_lists
  WHERE task_lists.id = tasks.list_id
  AND task_lists.owner_id = (select auth.uid())
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.task_lists
  WHERE task_lists.id = tasks.list_id
  AND task_lists.owner_id = (select auth.uid())
));

CREATE POLICY "Users can delete tasks from their own lists"
ON public.tasks FOR DELETE TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.task_lists
  WHERE task_lists.id = tasks.list_id
  AND task_lists.owner_id = (select auth.uid())
));

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER task_lists_set_updated_at
BEFORE UPDATE ON public.task_lists
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER tasks_set_updated_at
BEFORE UPDATE ON public.tasks
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.create_taskflow_starter_list()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  starter_list_id uuid;
BEGIN
  INSERT INTO public.task_lists (owner_id, name)
  VALUES (NEW.id, 'Getting started')
  RETURNING id INTO starter_list_id;

  INSERT INTO public.tasks (list_id, title) VALUES
    (starter_list_id, 'Explore your first TaskFlow list'),
    (starter_list_id, 'Add a task you want to complete'),
    (starter_list_id, 'Check off a task when it is done');

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.create_taskflow_starter_list() FROM public, anon, authenticated;

CREATE TRIGGER on_auth_user_created_taskflow
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.create_taskflow_starter_list();