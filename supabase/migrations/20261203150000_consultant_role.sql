-- A third kind of account: the consultant, who checks a course's content and says what they
-- think of it (see the next migration).
--
-- On its own because a value added to an enum cannot be used in the transaction that adds it,
-- and each migration runs in one transaction.

alter type public.user_role add value 'consultant';
