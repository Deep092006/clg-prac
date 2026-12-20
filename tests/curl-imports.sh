#!/bin/bash
# curl proof: students import preview (P5.1)
BASE=http://localhost:4000/api/v1
TS=$(date +%s)
PASS=0; FAIL=0

check() {
  local name="$1" want="$2" got="$3"
  if [ "$want" = "$got" ]; then echo "PASS  $name"; PASS=$((PASS+1));
  else echo "FAIL  $name (want $want, got $got)"; FAIL=$((FAIL+1)); fi
}

code() { curl -s -o /tmp/resp.json -w "%{http_code}" "$@"; }
field() { python3 -c "import json; d=json.load(open('/tmp/resp.json')); print(eval(\"$1\"))" 2>/dev/null; }

curl -s -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d '{"email":"dept@demo.edu","password":"Dept@1234"}' > /tmp/resp.json
DEPT=$(field "d['data']['access_token']")

curl -s $BASE/masters/batches -H "Authorization: Bearer $DEPT" > /tmp/resp.json
BATCH=$(field "d['data'][0]['name']")

# valid file: 2 valid rows
cat > /tmp/students-$TS.csv <<EOF
full_name,email,roll_number,department,batch,cgpa,skills
Curl One,curl1-$TS@demo.edu,CURL${TS}A,CSE,$BATCH,8.5,"JavaScript, React"
Curl Two,curl2-$TS@demo.edu,CURL${TS}B,CSE,$BATCH,7.9,SQL
EOF

C=$(code -X POST $BASE/dept/imports/students/preview -H "Authorization: Bearer $DEPT" -F "file=@/tmp/students-$TS.csv")
check "preview valid file" 201 "$C"
check "valid count 2" 2 "$(field "d['data']['counts']['valid']")"
JOB=$(field "d['data']['id']")

# duplicate (same roll twice in file) + error rows
cat > /tmp/students-bad-$TS.csv <<EOF
full_name,email,roll_number,department,batch,cgpa
Curl Dup,curl3-$TS@demo.edu,CURL${TS}D,CSE,$BATCH,8.0
Curl Dup2,curl4-$TS@demo.edu,CURL${TS}D,CSE,$BATCH,8.0
Curl Bad,curl5-$TS@demo.edu,CURL${TS}C,XXX,$BATCH,8.0
EOF

C=$(code -X POST $BASE/dept/imports/students/preview -H "Authorization: Bearer $DEPT" -F "file=@/tmp/students-bad-$TS.csv")
check "preview dup+error file" 201 "$C"
check "duplicate count 1" 1 "$(field "d['data']['counts']['duplicate']")"
check "error count 1" 1 "$(field "d['data']['counts']['error']")"

# missing column
cat > /tmp/students-nocol-$TS.csv <<EOF
full_name,email,department,batch
Curl NoCol,curl5-$TS@demo.edu,CSE,$BATCH
EOF

C=$(code -X POST $BASE/dept/imports/students/preview -H "Authorization: Bearer $DEPT" -F "file=@/tmp/students-nocol-$TS.csv")
check "missing column 400" 400 "$C"

# get job
C=$(code $BASE/dept/imports/$JOB -H "Authorization: Bearer $DEPT")
check "get job" 200 "$C"
check "job rows 2" 2 "$(field "len(d['data']['rows'])")"

C=$(code $BASE/dept/imports/not-a-uuid -H "Authorization: Bearer $DEPT")
check "bad job id 404" 404 "$C"

# confirm flow: create a student, download credentials once, sign in
C=$(code -X POST $BASE/dept/imports/$JOB/confirm -H "Authorization: Bearer $DEPT")
check "confirm import" 200 "$C"
check "imported 2" 2 "$(field "d['data']['imported']")"

C=$(code -X POST $BASE/dept/imports/$JOB/confirm -H "Authorization: Bearer $DEPT")
check "confirm twice 400" 400 "$C"

C=$(code $BASE/dept/imports/$JOB/credentials -H "Authorization: Bearer $DEPT")
check "credentials download" 200 "$C"
TEMP=$(sed -n '2p' /tmp/resp.json | cut -d, -f3)

C=$(code $BASE/dept/imports/$JOB/credentials -H "Authorization: Bearer $DEPT")
check "credentials second time 410" 410 "$C"

C=$(code -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d "{\"email\":\"curl1-$TS@demo.edu\",\"password\":\"$TEMP\"}")
check "temp password signin" 200 "$C"
STOKEN=$(field "d['data']['access_token']")

C=$(code $BASE/student/profile -H "Authorization: Bearer $STOKEN")
check "password change gate 403" 403 "$C"

# mapping flow: messy headers -> parse -> manual mapping preview
cat > /tmp/students-messy-$TS.csv <<EOF
Student Name,Mail,Enrol No,Dept Code,Batch
Map Curl,mapcurl-$TS@demo.edu,MAPC$TS,CSE,$BATCH
EOF

C=$(code -X POST $BASE/dept/imports/students/parse -H "Authorization: Bearer $DEPT" -F "file=@/tmp/students-messy-$TS.csv")
check "parse messy file" 200 "$C"
check "parse suggests email" "Mail" "$(field "d['data']['suggested_mapping']['email']")"

C=$(code -X POST $BASE/dept/imports/students/preview -H "Authorization: Bearer $DEPT" -F "file=@/tmp/students-messy-$TS.csv" -F "mapping={\"full_name\":\"Student Name\",\"email\":\"Mail\",\"roll_number\":\"Enrol No\",\"department\":\"Dept Code\",\"batch\":\"Batch\"}")
check "preview with mapping" 201 "$C"
check "mapped valid 1" 1 "$(field "d['data']['counts']['valid']")"

# round results flow: fresh drive, demo student applies, shortlist, import
curl -s $BASE/dept/companies -H "Authorization: Bearer $DEPT" > /tmp/resp.json
CID=$(field "d['data'][0]['id']")
curl -s $BASE/masters/departments -H "Authorization: Bearer $DEPT" > /tmp/resp.json
DID=$(python3 -c "
import json
d=json.load(open('/tmp/resp.json'))
for x in d['data']:
    if x.get('code')=='CSE': print(x['id']); break
")
curl -s $BASE/masters/batches -H "Authorization: Bearer $DEPT" > /tmp/resp.json
BID=$(field "d['data'][0]['id']")
DEADLINE=$(python3 -c "from datetime import datetime, timedelta, timezone; print((datetime.now(timezone.utc)+timedelta(days=10)).strftime('%Y-%m-%dT%H:%M:%SZ'))")

C=$(code -X POST $BASE/dept/drives -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"company_id\":\"$CID\",\"title\":\"Curl Round Drive $TS\",\"role_title\":\"SDE\",\"apply_deadline\":\"$DEADLINE\",\"min_cgpa\":7.0,\"department_ids\":[\"$DID\"],\"batch_ids\":[\"$BID\"]}")
check "round drive create" 201 "$C"
DRIVE=$(field "d['data']['id']")

curl -s -X POST $BASE/dept/drives/$DRIVE/publish -H "Authorization: Bearer $DEPT" > /dev/null

curl -s -X POST $BASE/auth/signin -H 'Content-Type: application/json' -d '{"email":"student@demo.edu","password":"Student@1234"}' > /tmp/resp.json
STOK=$(field "d['data']['access_token']")

C=$(code -X POST $BASE/student/drives/$DRIVE/apply -H "Authorization: Bearer $STOK" -H 'Content-Type: application/json' -d '{"accept_drive_share":true}')
check "demo student apply" 201 "$C"
APP=$(field "d['data']['id']")

curl -s -X POST $BASE/dept/drives/$DRIVE/shortlist -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"application_ids\":[\"$APP\"]}" > /dev/null

C=$(code -X POST $BASE/dept/drives/$DRIVE/rounds -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d '{"name":"Curl round"}')
check "round create" 201 "$C"
ROUND=$(field "d['data']['id']")

curl -s $BASE/student/profile -H "Authorization: Bearer $STOK" > /tmp/resp.json
SROLL=$(field "d['data']['roll_number']")

cat > /tmp/results-$TS.csv <<EOF
roll_number,result,score
$SROLL,PASS,88
NOROLL$TS,PASS,50
EOF

C=$(code -X POST $BASE/dept/imports/rounds/$ROUND/preview -H "Authorization: Bearer $DEPT" -F "file=@/tmp/results-$TS.csv")
check "round preview" 201 "$C"
check "round preview valid 1" 1 "$(field "d['data']['counts']['valid']")"
check "round preview error 1" 1 "$(field "d['data']['counts']['error']")"
RJOB=$(field "d['data']['id']")

C=$(code -X POST $BASE/dept/imports/$RJOB/confirm -H "Authorization: Bearer $DEPT")
check "round confirm" 200 "$C"
check "round imported 1" 1 "$(field "d['data']['imported']")"

curl -s $BASE/dept/drives/$DRIVE/applicants -H "Authorization: Bearer $DEPT" > /tmp/resp.json
check "applicant IN_ROUNDS" "IN_ROUNDS" "$(field "d['data'][0]['status']")"

C=$(code -X POST $BASE/dept/imports/rounds/not-a-uuid/preview -H "Authorization: Bearer $DEPT" -F "file=@/tmp/results-$TS.csv")
check "round bad id 404" 404 "$C"

echo ""
echo "curl-imports: $PASS passed, $FAIL failed"
