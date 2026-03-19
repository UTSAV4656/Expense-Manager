const baseUrl = process.env.BASE_URL ?? "http://localhost:3000";

function u(path) {
  return new URL(path, baseUrl).toString();
}

async function http(name, { method = "GET", path, headers, body }) {
  const res = await fetch(u(path), {
    method,
    headers: { ...(headers ?? {}), ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // ignore
  }

  return { name, status: res.status, ok: res.ok, json, text };
}

function assertStatus(r, allowed) {
  if (!allowed.includes(r.status)) {
    const details = r.json ? JSON.stringify(r.json) : r.text;
    throw new Error(`${r.name} expected ${allowed.join("/")} but got ${r.status}. ${details}`);
  }
}

function randEmail() {
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, "");
  const n = Math.floor(Math.random() * 1e6);
  return `api.crud.${stamp}.${n}@example.com`;
}

async function main() {
  const created = {
    userId: null,
    categoryId: null,
    projectId: null,
    peopleId: null,
    expenseId: null,
    incomeId: null,
  };

  const email = randEmail();
  const password = "Test1234!";
  const fullName = "API CRUD Test";

  try {
    // 1) Create user (signup)
    const signup = await http("POST /api/auth/signup", {
      method: "POST",
      path: "/api/auth/signup",
      body: { email, password, full_name: fullName, mobile_no: "9999999999", currency: "INR" },
    });
    // Some implementations might return 201 or 200
    assertStatus(signup, [201, 200]);

    created.userId =
      signup.json?.user?.id ??
      signup.json?.user?.UserID ??
      signup.json?.user?.user_id ??
      signup.json?.user?.UserId ??
      null;

    if (!created.userId) {
      throw new Error(`Signup succeeded but could not find user id in response: ${JSON.stringify(signup.json)}`);
    }

    // 2) Login with created user
    const login = await http("POST /api/auth/login", {
      method: "POST",
      path: "/api/auth/login",
      body: { email, password },
    });
    assertStatus(login, [200]);

    // 3) Create category
    const catCreate = await http("POST /api/categories", {
      method: "POST",
      path: "/api/categories",
      body: {
        user_id: Number(created.userId),
        category_name: "CRUD Test Category",
        is_expense: true,
        is_income: false,
        sequence: 999,
      },
    });
    assertStatus(catCreate, [201]);
    created.categoryId = catCreate.json?.category?.category_id ?? null;
    if (!created.categoryId) throw new Error(`No category_id in response: ${JSON.stringify(catCreate.json)}`);

    // 4) Create project
    const projCreate = await http("POST /api/projects", {
      method: "POST",
      path: "/api/projects",
      body: {
        user_id: Number(created.userId),
        project_name: "CRUD Test Project",
        project_description: "Temp project for API testing",
        project_start_date: new Date().toISOString().slice(0, 10),
        is_active: true,
      },
    });
    assertStatus(projCreate, [201]);
    created.projectId = projCreate.json?.project?.project_id ?? null;
    if (!created.projectId) throw new Error(`No project_id in response: ${JSON.stringify(projCreate.json)}`);

    // 5) Create people
    const peopleCreate = await http("POST /api/peoples", {
      method: "POST",
      path: "/api/peoples",
      body: {
        user_id: Number(created.userId),
        people_name: "CRUD Test Person",
        email: `person.${email}`,
        mobile_no: "8888888888",
        description: "Temp person for API testing",
        password: "temp",
      },
    });
    assertStatus(peopleCreate, [201]);
    created.peopleId = peopleCreate.json?.people?.people_id ?? null;
    if (!created.peopleId) throw new Error(`No people_id in response: ${JSON.stringify(peopleCreate.json)}`);

    // 6) Create expense
    const expenseCreate = await http("POST /api/expenses", {
      method: "POST",
      path: "/api/expenses",
      body: {
        user_id: Number(created.userId),
        amount: 123.45,
        expense_date: new Date().toISOString().slice(0, 10),
        category_id: String(created.categoryId),
        people_id: String(created.peopleId),
        project_id: String(created.projectId),
        description: "CRUD test expense",
      },
    });
    assertStatus(expenseCreate, [201]);
    created.expenseId = expenseCreate.json?.expense?.expense_id ?? null;
    if (!created.expenseId) throw new Error(`No expense_id in response: ${JSON.stringify(expenseCreate.json)}`);

    // 7) Create income
    const incomeCreate = await http("POST /api/incomes", {
      method: "POST",
      path: "/api/incomes",
      body: {
        user_id: Number(created.userId),
        amount: 500.0,
        income_date: new Date().toISOString().slice(0, 10),
        category_id: String(created.categoryId),
        people_id: String(created.peopleId),
        project_id: String(created.projectId),
        description: "CRUD test income",
      },
    });
    assertStatus(incomeCreate, [201]);
    created.incomeId = incomeCreate.json?.income?.income_id ?? null;
    if (!created.incomeId) throw new Error(`No income_id in response: ${JSON.stringify(incomeCreate.json)}`);

    // 8) Update category (PUT)
    const catUpdate = await http("PUT /api/categories/[id]", {
      method: "PUT",
      path: `/api/categories/${created.categoryId}`,
      body: { category_name: "CRUD Test Category (Updated)" },
    });
    assertStatus(catUpdate, [200]);

    console.log("CRUD OK: created + updated successfully");
  } finally {
    // Cleanup: delete in reverse order (best-effort)
    const del = async (name, req, allowed = [200, 204, 404]) => {
      try {
        const r = await http(name, req);
        if (!allowed.includes(r.status)) {
          console.warn(`${name} cleanup unexpected status ${r.status}`);
        } else {
          console.log(`${name} cleanup ${r.status}`);
        }
      } catch (e) {
        console.warn(`${name} cleanup failed: ${String(e)}`);
      }
    };

    if (created.incomeId) {
      await del("DELETE /api/incomes/[id]", { method: "DELETE", path: `/api/incomes/${created.incomeId}` });
    }
    if (created.expenseId) {
      await del("DELETE /api/expenses/[id]", { method: "DELETE", path: `/api/expenses/${created.expenseId}` });
    }
    if (created.peopleId) {
      await del("DELETE /api/peoples/[id]", { method: "DELETE", path: `/api/peoples/${created.peopleId}` });
    }
    if (created.projectId) {
      await del("DELETE /api/projects/[id]", { method: "DELETE", path: `/api/projects/${created.projectId}` });
    }
    if (created.categoryId) {
      await del("DELETE /api/categories/[id]", { method: "DELETE", path: `/api/categories/${created.categoryId}` });
    }
    if (created.userId) {
      await del("DELETE /api/users?id=...", { method: "DELETE", path: `/api/users?id=${created.userId}` });
    }
  }
}

main().catch((e) => {
  console.error(String(e));
  process.exit(1);
});

