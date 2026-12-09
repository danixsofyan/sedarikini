CREATE FUNCTION core.fn_set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE FUNCTION core.fn_prevent_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_SCHEMA || '.' || TG_TABLE_NAME;
END;
$$;
--> statement-breakpoint
DO $$
DECLARE
  target record;
BEGIN
  FOR target IN
    SELECT table_schema, table_name FROM information_schema.columns
    WHERE column_name = 'updated_at' AND table_schema IN ('core', 'blog', 'store')
  LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON %I.%I FOR EACH ROW EXECUTE FUNCTION core.fn_set_updated_at()',
      target.table_name, target.table_schema, target.table_name
    );
  END LOOP;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER trg_audit_logs_append_only BEFORE UPDATE OR DELETE ON core.audit_logs FOR EACH ROW EXECUTE FUNCTION core.fn_prevent_mutation();
--> statement-breakpoint
CREATE TRIGGER trg_inventory_movements_append_only BEFORE UPDATE OR DELETE ON store.inventory_movements FOR EACH ROW EXECUTE FUNCTION core.fn_prevent_mutation();
