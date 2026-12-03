UPDATE products
SET badge = replace(replace(badge, 'FraganUS', 'Fraganus'), 'FRAGANUS', 'Fraganus'),
    edit_version = edit_version + 1
WHERE instr(badge, 'FraganUS') > 0 OR instr(badge, 'FRAGANUS') > 0;
