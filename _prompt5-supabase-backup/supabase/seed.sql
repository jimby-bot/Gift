-- =============================================================================
-- supabase/seed.sql — OPTIONAL development data for Solano IMS
-- =============================================================================
-- ⚠️  This file is for DEVELOPMENT environments only. It inserts the same 20
--     supply items that shipped with the old localStorage demo so the app
--     feels familiar during development and testing.
--
-- It is safe to re-run: `on conflict (barcode) do nothing` means existing
-- rows are never modified and no duplicates are created.
--
-- Deliberately NOT seeded (do not add these):
--   • Users/profiles — passwords live in Supabase Auth, never in SQL.
--   • Requests / transactions — real operational records; fabricating them in
--     a production database would corrupt the audit trail.
--
-- How to apply (choose one):
--   • Supabase Dashboard → SQL Editor → paste this file → Run
--   • CLI:  psql -f supabase/seed.sql   (using your DB connection string)
--
-- Applying seed.sql does NOT apply the migrations in supabase/migrations/ —
-- run those first (see README).
-- =============================================================================

-- The audit trigger on inventory_items writes an ITEM_CREATED transaction for
-- every insert. Seeded rows have no real actor, so silence the trigger for
-- this transaction only (local to this session/transaction via set_config).
select set_config('app.skip_inventory_log', 'on', true);

insert into public.inventory_items
  (name, category, barcode, quantity, unit, minimum_stock, description)
values
  ('Bond Paper (A4, 70gsm)',        'Paper Products',      '4800000000019', 42,  'ream',  10,  'A4 short bond paper, 70 gsm, 500 sheets per ream.'),
  ('Bond Paper (Letter, 70gsm)',    'Paper Products',      '4800000000026', 30,  'ream',  10,  'Letter-size bond paper (8.5 x 11 in), 70 gsm, 500 sheets per ream.'),
  ('Ballpen (Black)',               'Writing Instruments', '4800000000033', 240, 'piece', 100, 'Black ballpoint pen, 0.7mm tip.'),
  ('Ballpen (Blue)',                'Writing Instruments', '4800000000040', 185, 'piece', 100, 'Blue ballpoint pen, 0.7mm tip.'),
  ('Ballpen (Red)',                 'Writing Instruments', '4800000000057', 95,  'piece', 50,  'Red ballpoint pen for checking and grading.'),
  ('Pencil (No. 2)',                'Writing Instruments', '4800000000064', 160, 'piece', 80,  'Standard No. 2 graphite pencil.'),
  ('Whiteboard Marker (Black)',     'Teaching Materials',  '4800000000071', 48,  'piece', 24,  'Black ink whiteboard marker, bullet tip.'),
  ('Whiteboard Marker (Blue)',      'Teaching Materials',  '4800000000088', 32,  'piece', 24,  'Blue ink whiteboard marker, bullet tip.'),
  ('Chalk (White)',                 'Teaching Materials',  '4800000000095', 14,  'box',   6,   'Dustless white chalk, 100 sticks per box.'),
  ('Colored Chalk',                 'Teaching Materials',  '4800000000101', 5,   'box',   6,   'Assorted colored chalk, 12 sticks per box.'),
  ('Long Folder',                   'Paper Products',      '4800000000118', 150, 'piece', 50,  'Pressboard long folder with fastener.'),
  ('Expanding Folder',              'Paper Products',      '4800000000125', 60,  'piece', 20,  '13-layer expanding file folder, long size.'),
  ('Stapler (Heavy-Duty)',          'Office Supplies',     '4800000000132', 6,   'piece', 3,   'Heavy-duty stapler for 25 to 50 sheets.'),
  ('Staples Wire (No. 35)',         'Office Supplies',     '4800000000149', 22,  'box',   10,  'Standard staples wire No. 35, 5000 pieces per box.'),
  ('Scissors (8 in)',               'Office Supplies',     '4800000000156', 18,  'piece', 10,  'Stainless steel scissors, 8 inches.'),
  ('Transparent Tape',              'Office Supplies',     '4800000000163', 30,  'roll',  12,  'Clear adhesive tape, 2 inches x 50 yards.'),
  ('Masking Tape',                  'Office Supplies',     '4800000000170', 24,  'roll',  12,  'General-purpose masking tape, 1 inch x 40 yards.'),
  ('Sticky Notes (3x3)',            'Office Supplies',     '4800000000187', 40,  'pad',   15,  'Assorted neon sticky notes, 100 sheets per pad.'),
  ('Brown Envelope (Long)',         'Office Supplies',     '4800000000194', 180, 'piece', 60,  'Kraft brown envelope, long size, gummed flap.'),
  ('Eraser',                        'Writing Instruments', '4800000000200', 120, 'piece', 50,  'White polyurethane eraser, non-abrasive.')
on conflict (barcode) do nothing;
