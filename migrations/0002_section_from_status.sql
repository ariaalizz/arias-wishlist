-- items marked "on the way" or "collected" used to stay on the wishlist; move them over
update items set section = 'collection' where status != 'wishlist' and section = 'wishlist';
