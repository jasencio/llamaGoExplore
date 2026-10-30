package ec.llamagoexplore.core.controllers;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.info.BuildProperties;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import java.util.Arrays;
import java.util.stream.Collectors;

@Controller
public class StatusController {

    private final ObjectProvider<BuildProperties> buildProperties;
    private final Environment environment;

    @Value("${spring.application.name:llamaGoExploreCore}")
    private String applicationName;

    public StatusController(ObjectProvider<BuildProperties> buildProperties, Environment environment) {
        this.buildProperties = buildProperties;
        this.environment = environment;
    }

    @GetMapping({"", "/"})
    public String status(Model model) {
        BuildProperties build = buildProperties.getIfAvailable();
        String version = build == null ? "development" : build.getVersion();
        String profiles = Arrays.stream(environment.getActiveProfiles())
                .collect(Collectors.joining(", "));

        model.addAttribute("applicationName", applicationName);
        model.addAttribute("releaseVersion", version);
        model.addAttribute("activeProfiles", profiles.isBlank() ? "default" : profiles);
        return "status";
    }
}