
// ==========================================
// DIRECCIÓN DE TU API EN RENDER
// ==========================================
const API_URL = "https://fastapi-f9ix.onrender.com";

// ==========================================
// ELEMENTOS DEL HTML
// ==========================================
const loginSection = document.getElementById("loginSection");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("loginForm");
const movieForm = document.getElementById("movieForm");
const moviesTable = document.getElementById("moviesTable");

let movies = [];

// ==========================================
// OBTENER TOKEN JWT
// ==========================================
function getToken() {
    return sessionStorage.getItem("token");
}

// ==========================================
// PETICIONES A FASTAPI
// ==========================================
async function apiRequest(endpoint, options = {}) {

    const headers = {
        ...options.headers
    };

    // Agregar token solamente si existe
    if (getToken()) {
        headers["Authorization"] = `Bearer ${getToken()}`;
    }

    // Configurar JSON cuando se envía información
    if (options.body) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(API_URL + endpoint, {
        ...options,
        headers
    });

    if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("token");

        dashboard.hidden = true;
        loginSection.hidden = false;

        throw new Error("Sesión no válida. Inicia sesión nuevamente.");
    }

    const text = await response.text();

    let result = null;

    try {
        result = text ? JSON.parse(text) : null;
    } catch {
        result = text;
    }

    if (!response.ok) {
        throw new Error(
            result?.message ||
            result?.detail ||
            "Error en la solicitud"
        );
    }

    return result;
}

// ==========================================
// INICIAR SESIÓN CON JWT
// ==========================================
loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("loginMessage");

    message.textContent = "Iniciando sesión...";

    try {

        const response = await fetch(API_URL + "/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Credenciales incorrectas"
            );
        }

        // FastAPI devuelve el JWT como texto JSON
        const token = typeof result === "string"
            ? result
            : result.access_token;

        if (!token) {
            throw new Error("No se recibió el token JWT");
        }

        // Guardar token
        sessionStorage.setItem("token", token);

        // Mostrar panel
        loginSection.hidden = true;
        dashboard.hidden = false;

        loginForm.reset();
        message.textContent = "";

        // Cargar películas
        await loadMovies();

    } catch (error) {

        message.textContent = error.message;
        console.error("Error de inicio de sesión:", error);

    }
});

// ==========================================
// CONSULTAR PELÍCULAS
// ==========================================
async function loadMovies() {

    try {

        moviesTable.innerHTML =
            "<tr><td colspan='6'>Cargando películas...</td></tr>";

        const data = await apiRequest("/movies");

        movies = Array.isArray(data)
            ? data
            : data.movies || [];

        renderMovies();

        document.getElementById("movieMessage").textContent = "";

    } catch (error) {

        moviesTable.innerHTML = "";

        document.getElementById("movieMessage").textContent =
            error.message;

        console.error("Error al consultar películas:", error);
    }
}

// ==========================================
// MOSTRAR PELÍCULAS EN LA TABLA
// ==========================================
function renderMovies() {

    moviesTable.innerHTML = "";

    movies.forEach(movie => {

        const row = document.createElement("tr");

        const values = [
            movie.id,
            movie.title,
            movie.year,
            movie.rating,
            movie.category
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value ?? "";

            row.appendChild(cell);
        });

        const actions = document.createElement("td");

        // Botón editar
        const editButton = document.createElement("button");

        editButton.textContent = "Editar";
        editButton.className = "edit";

        editButton.addEventListener("click", () => {
            editMovie(movie.id);
        });

        // Botón eliminar
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Eliminar";
        deleteButton.className = "delete";

        deleteButton.addEventListener("click", () => {
            deleteMovie(movie.id);
        });

        actions.append(editButton, deleteButton);

        row.appendChild(actions);

        moviesTable.appendChild(row);
    });
}

// ==========================================
// REGISTRAR O ACTUALIZAR PELÍCULA
// ==========================================
movieForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const id = document.getElementById("movieId").value;

    const movieData = {

        title: document.getElementById("title").value,

        overview: document.getElementById("overview").value,

        year: Number(document.getElementById("year").value),

        rating: Number(document.getElementById("rating").value),

        category: document.getElementById("category").value
    };

    try {

        if (id) {

            await apiRequest(`/movies/${id}`, {
                method: "PUT",
                body: JSON.stringify(movieData)
            });

            showMessage("Película actualizada correctamente");

        } else {

            await apiRequest("/movies", {
                method: "POST",
                body: JSON.stringify(movieData)
            });

            showMessage("Película registrada correctamente");
        }

        resetForm();

        await loadMovies();

    } catch (error) {

        showMessage(error.message);

        console.error("Error al guardar película:", error);
    }
});

// ==========================================
// EDITAR PELÍCULA
// ==========================================
function editMovie(id) {

    const movie = movies.find(item => item.id === id);

    if (!movie) return;

    document.getElementById("movieId").value = movie.id;

    document.getElementById("title").value = movie.title;

    document.getElementById("overview").value = movie.overview;

    document.getElementById("year").value = movie.year;

    document.getElementById("rating").value = movie.rating;

    document.getElementById("category").value = movie.category;

    document.getElementById("formTitle").textContent =
        "Editar película";

    document.getElementById("saveBtn").textContent =
        "Actualizar película";

    document.getElementById("cancelBtn").hidden = false;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// ==========================================
// ELIMINAR PELÍCULA
// ==========================================
async function deleteMovie(id) {

    if (!confirm("¿Deseas eliminar esta película?")) return;

    try {

        await apiRequest(`/movies/${id}`, {
            method: "DELETE"
        });

        showMessage("Película eliminada correctamente");

        await loadMovies();

    } catch (error) {

        showMessage(error.message);

        console.error("Error al eliminar película:", error);
    }
}

// ==========================================
// LIMPIAR FORMULARIO
// ==========================================
function resetForm() {

    movieForm.reset();

    document.getElementById("movieId").value = "";

    document.getElementById("formTitle").textContent =
        "Agregar película";

    document.getElementById("saveBtn").textContent =
        "Guardar película";

    document.getElementById("cancelBtn").hidden = true;
}

// ==========================================
// BOTONES
// ==========================================
document.getElementById("cancelBtn")
    .addEventListener("click", resetForm);

document.getElementById("refreshBtn")
    .addEventListener("click", loadMovies);

// ==========================================
// MOSTRAR MENSAJES
// ==========================================
function showMessage(message) {

    document.getElementById("movieMessage").textContent = message;
}

// ==========================================
// CERRAR SESIÓN
// ==========================================
document.getElementById("logoutBtn")
    .addEventListener("click", () => {

        sessionStorage.removeItem("token");

        dashboard.hidden = true;
        loginSection.hidden = false;

        movies = [];

        moviesTable.innerHTML = "";

        loginForm.reset();
        movieForm.reset();

        document.getElementById("loginMessage").textContent = "";

        document.getElementById("movieMessage").textContent = "";
    });

// ==========================================
// RECUPERAR SESIÓN
// ==========================================
if (getToken()) {

    loginSection.hidden = true;
    dashboard.hidden = false;

    loadMovies();

}
