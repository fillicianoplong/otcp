-- Share link RPCs and want-list payload on open_share (idempotent for SQL editor paste).

CREATE OR REPLACE FUNCTION public.create_share_link(
  p_target_kind text,
  p_target_id uuid
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_token text;
  v_hash bytea;
  v_uid uuid;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthorized';
  END IF;

  IF p_target_kind NOT IN ('deck', 'want_list') THEN
    RAISE EXCEPTION 'invalid target_kind';
  END IF;

  IF p_target_kind = 'deck' THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.decks d
      WHERE d.id = p_target_id
        AND d.owner_id = v_uid
    ) THEN
      RAISE EXCEPTION 'not_found';
    END IF;
  ELSIF p_target_kind = 'want_list' THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.want_lists w
      WHERE w.id = p_target_id
        AND w.owner_id = v_uid
    ) THEN
      RAISE EXCEPTION 'not_found';
    END IF;
  END IF;

  v_token := encode(gen_random_bytes(32), 'hex');
  v_hash := digest(v_token, 'sha256');

  INSERT INTO public.share_links (target_kind, target_id, token_hash)
  VALUES (p_target_kind, p_target_id, v_hash);

  RETURN v_token;
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_share_link(p_token text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hash bytea;
  v_uid uuid;
  v_updated integer;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN false;
  END IF;

  IF p_token IS NULL OR length(trim(p_token)) = 0 THEN
    RETURN false;
  END IF;

  v_hash := digest(p_token, 'sha256');

  UPDATE public.share_links sl
  SET revoked_at = now()
  WHERE sl.token_hash = v_hash
    AND sl.revoked_at IS NULL
    AND (
      (
        sl.target_kind = 'deck'
        AND EXISTS (
          SELECT 1
          FROM public.decks d
          WHERE d.id = sl.target_id
            AND d.owner_id = v_uid
        )
      )
      OR (
        sl.target_kind = 'want_list'
        AND EXISTS (
          SELECT 1
          FROM public.want_lists w
          WHERE w.id = sl.target_id
            AND w.owner_id = v_uid
        )
      )
    );

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.create_share_link(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_share_link(text, uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.revoke_share_link(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.revoke_share_link(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.open_share(token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hash bytea;
  v_link public.share_links%ROWTYPE;
  v_row jsonb;
BEGIN
  IF token IS NULL OR length(trim(token)) = 0 THEN
    RETURN NULL;
  END IF;

  v_hash := digest(token, 'sha256');

  SELECT *
  INTO v_link
  FROM public.share_links
  WHERE token_hash = v_hash
    AND revoked_at IS NULL;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF v_link.target_kind = 'deck' THEN
    SELECT to_jsonb(d.*)
    INTO v_row
    FROM public.decks d
    WHERE d.id = v_link.target_id;
  ELSIF v_link.target_kind = 'want_list' THEN
    SELECT jsonb_build_object(
      'list',
      to_jsonb(w.*),
      'items',
      COALESCE(
        (
          SELECT jsonb_agg(to_jsonb(i.*) ORDER BY i.id)
          FROM public.want_list_items i
          WHERE i.want_list_id = w.id
        ),
        '[]'::jsonb
      )
    )
    INTO v_row
    FROM public.want_lists w
    WHERE w.id = v_link.target_id;
  END IF;

  IF v_row IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object(
    'target_kind',
    v_link.target_kind,
    'target',
    v_row
  );
END;
$$;

REVOKE ALL ON FUNCTION public.open_share(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.open_share(text) TO anon, authenticated;