CREATE TABLE public.profiles (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 display_name text NOT NULL DEFAULT '',
 avatar text NOT NULL DEFAULT '🌱',
 app_state jsonb,
 revision bigint NOT NULL DEFAULT 0,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own profile" ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) = id);
CREATE POLICY "Create own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "Update own profile" ON public.profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "Delete own profile" ON public.profiles FOR DELETE TO authenticated USING ((select auth.uid()) = id);
CREATE FUNCTION public.create_habit_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 INSERT INTO public.profiles(id, display_name) VALUES (NEW.id, coalesce(NEW.raw_user_meta_data->>'display_name', ''));
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.create_habit_profile() FROM PUBLIC;
CREATE TRIGGER on_habit_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_habit_profile();
CREATE FUNCTION public.bump_profile_revision() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN NEW.revision = OLD.revision + 1; NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER profile_revision BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.bump_profile_revision();