package ec.llamagoexplore.core.migrations;

public interface MongoMigration {
    String version();

    String description();

    void apply();
}
