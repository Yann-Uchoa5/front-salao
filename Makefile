# Makefile para Gerenciamento de Aplicações React/Vite com Docker Compose

# Variáveis (opcional, pode ser removido para maior concisão se os nomes dos serviços forem fixos)
# DOCKER_COMPOSE = docker compose -f docker-compose.yml # Comentado, pois 'docker compose' já funciona na maioria dos casos

.PHONY: dev prod test down

# Inicia o ambiente de desenvolvimento (frontend-dev)
# Constrói a imagem se ela não existir ou estiver desatualizada, e roda em foreground para ver logs
dev:
	docker compose up --build frontend-dev

# Inicia o ambiente de produção (frontend-prod)
# Constrói a imagem se necessário e roda em detached mode (-d)
prod:
	docker compose up --build -d frontend-prod

# Para e remove os contêineres e redes dos serviços definidos no docker-compose.yml
down:
	docker compose down

# Executa os testes (frontend-test)
# Nota: Assumimos que 'npm test' está configurado no Dockerfile.test ou no comando do serviço.
# O '--abort-on-container-exit' é útil para CI/CD ou quando você quer que o make pare se os testes falharem.
test:
	@echo "Executando testes (frontend-test)..."
	docker compose --profile test up --build frontend-test --abort-on-container-exit