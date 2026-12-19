#!/bin/bash
# curl proof: drives lifecycle (P2.2)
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

# get ids
curl -s $BASE/dept/companies -H "Authorization: Bearer $DEPT" > /tmp/resp.json
CID=$(field "d['data'][0]['id']")
curl -s $BASE/masters/departments -H "Authorization: Bearer $DEPT" > /tmp/resp.json
DID=$(field "d['data'][0]['id']")
curl -s $BASE/masters/batches -H "Authorization: Bearer $DEPT" > /tmp/resp.json
BID=$(field "d['data'][0]['id']")

DEADLINE=$(python3 -c "from datetime import datetime, timedelta, timezone; print((datetime.now(timezone.utc)+timedelta(days=10)).strftime('%Y-%m-%dT%H:%M:%SZ'))")
C=$(code -X POST $BASE/dept/drives -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"company_id\":\"$CID\",\"title\":\"Curl Drive $TS\",\"role_title\":\"SDE\",\"apply_deadline\":\"$DEADLINE\",\"min_cgpa\":7.5,\"department_ids\":[\"$DID\"],\"batch_ids\":[\"$BID\"]}")
check "create drive" 201 "$C"
DRIVE=$(field "d['data']['id']")
STATUS=$(field "d['data']['status']"); check "starts as draft" "DRAFT" "$STATUS"

C=$(code -X POST $BASE/dept/drives/$DRIVE/publish -H "Authorization: Bearer $DEPT")
check "publish drive" 200 "$C"

# shrink deadline -> 400
EARLY=$(python3 -c "from datetime import datetime, timedelta, timezone; print((datetime.now(timezone.utc)+timedelta(days=2)).strftime('%Y-%m-%dT%H:%M:%SZ'))")
C=$(code -X PATCH $BASE/dept/drives/$DRIVE -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d "{\"apply_deadline\":\"$EARLY\"}")
check "deadline shrink blocked" 400 "$C"

# eligibility edit without reason -> 400
C=$(code -X PATCH $BASE/dept/drives/$DRIVE -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d '{"min_cgpa":7.0}')
check "eligibility edit no reason" 400 "$C"

# with reason -> 200
C=$(code -X PATCH $BASE/dept/drives/$DRIVE -H "Authorization: Bearer $DEPT" -H 'Content-Type: application/json' -d '{"min_cgpa":7.0,"reason":"Curl test relaxation"}')
check "eligibility edit with reason" 200 "$C"

# clone
C=$(code -X POST $BASE/dept/drives/$DRIVE/clone -H "Authorization: Bearer $DEPT")
check "clone drive" 201 "$C"

# close
C=$(code -X POST $BASE/dept/drives/$DRIVE/close -H "Authorization: Bearer $DEPT")
check "close drive" 200 "$C"

# list
C=$(code $BASE/dept/drives -H "Authorization: Bearer $DEPT"); check "list drives" 200 "$C"

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
