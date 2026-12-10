-- 개발자 표정 3종 추가
insert into public.expressions (id, name, description, emoji) values
  ('deadline', '마감 직전', '눈을 크게 부릅뜨고 이를 악문 채 식은땀 흘리는 초조한 얼굴', '😰'),
  ('dbdropped', 'DB 날림', '하얗게 질려 눈은 동그랗게, 입은 벌어진 채 얼어붙은 절망', '😨'),
  ('lgtm', 'LGTM', '눈을 반쯤 감고 입꼬리만 살짝 올린, 대충 보고 만족한 얼굴', '😌')
on conflict (id) do nothing;
