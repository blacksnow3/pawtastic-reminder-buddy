
CREATE OR REPLACE FUNCTION public.generate_medication_logs()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  current_date_val DATE;
  end_date_val DATE;
  times_per_day INT;
  interval_days INT;
  hour_offset INT;
  i INT;
BEGIN
  -- Determine end date (default 30 days if not set)
  end_date_val := COALESCE(NEW.end_date, NEW.start_date + INTERVAL '30 days');
  
  -- Skip as_needed frequency
  IF NEW.frequency = 'as_needed' THEN
    RETURN NEW;
  END IF;
  
  -- Determine times per day and interval
  times_per_day := 1;
  interval_days := 1;
  
  CASE NEW.frequency
    WHEN 'once_daily' THEN times_per_day := 1; interval_days := 1;
    WHEN 'twice_daily' THEN times_per_day := 2; interval_days := 1;
    WHEN 'three_times_daily' THEN times_per_day := 3; interval_days := 1;
    WHEN 'weekly' THEN times_per_day := 1; interval_days := 7;
    WHEN 'biweekly' THEN times_per_day := 1; interval_days := 14;
    WHEN 'monthly' THEN times_per_day := 1; interval_days := 30;
    ELSE times_per_day := 1; interval_days := 1;
  END CASE;
  
  current_date_val := NEW.start_date;
  
  WHILE current_date_val <= end_date_val LOOP
    FOR i IN 0..(times_per_day - 1) LOOP
      -- Space doses: 8am, 2pm, 8pm
      hour_offset := 8 + (i * (12 / times_per_day));
      
      INSERT INTO public.medication_logs (
        medication_id, user_id, scheduled_at, status
      ) VALUES (
        NEW.id,
        NEW.user_id,
        current_date_val + (hour_offset * INTERVAL '1 hour'),
        'pending'
      );
    END LOOP;
    
    current_date_val := current_date_val + (interval_days * INTERVAL '1 day');
  END LOOP;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_medication_created
  AFTER INSERT ON public.medications
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_medication_logs();
